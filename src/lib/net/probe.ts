import "server-only";
import dns from "node:dns";
import http from "node:http";
import https from "node:https";
import { isIP, type LookupFunction } from "node:net";
import type { TLSSocket } from "node:tls";
import { isPublicIp } from "./ip";

export type Hop = { url: string; status: number; location?: string };

export type Certificate = {
  issuer: string;
  subject: string;
  validFrom: string;
  validTo: string;
  daysRemaining: number;
  ageDays: number;
  trusted: boolean;
  error?: string;
};

export type ProbeResult =
  | {
      ok: true;
      hops: Hop[];
      finalUrl: string;
      finalStatus: number;
      address: string;
      headers: Record<string, string>;
      certificate: Certificate | null;
      timingMs: number;
    }
  | { ok: false; reason: "dns" | "blocked" | "timeout" | "network" | "too-many-redirects"; message: string; hops: Hop[] };

const MAX_REDIRECTS = 5;
const TIMEOUT_MS = 6000;
const DAY = 86_400_000;

class BlockedAddressError extends Error {
  code = "EBLOCKED";
}

/**
 * DNS lookup that refuses non-public addresses. It runs inside the socket
 * connection itself, so the address we check is the address we connect to
 * (no DNS-rebinding gap between "check" and "use").
 */
const safeLookup: LookupFunction = (hostname, options, callback) => {
  dns.lookup(hostname, { all: true, verbatim: true }, (err, addresses) => {
    if (err) return callback(err, "", 4);
    const list = addresses as dns.LookupAddress[];
    const bad = list.find((a) => !isPublicIp(a.address));
    if (bad || list.length === 0) {
      return callback(new BlockedAddressError(`Blocked non-public address ${bad?.address ?? ""}`), "", 4);
    }
    if ((options as dns.LookupOptions).all) return (callback as unknown as (e: null, a: dns.LookupAddress[]) => void)(null, list);
    callback(null, list[0].address, list[0].family);
  });
};

function requestOnce(target: URL, signal: AbortSignal) {
  return new Promise<{ status: number; headers: http.IncomingHttpHeaders; address: string; certificate: Certificate | null }>((resolve, reject) => {
    const lib = target.protocol === "https:" ? https : http;
    const req = lib.request(
      target,
      {
        method: "GET",
        lookup: safeLookup,
        signal,
        // Inspect certificates ourselves instead of failing the request,
        // so an invalid certificate becomes a finding rather than an error
        rejectUnauthorized: false,
        headers: {
          "user-agent": "CipherSight-LinkInspector/1.0 (+security check; no data stored)",
          accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
          "accept-encoding": "identity",
        },
      },
      (res) => {
        const socket = res.socket as TLSSocket;
        let certificate: Certificate | null = null;
        if (target.protocol === "https:" && typeof socket.getPeerCertificate === "function") {
          const c = socket.getPeerCertificate();
          if (c && c.valid_to) {
            const to = new Date(c.valid_to).getTime();
            const from = new Date(c.valid_from).getTime();
            const now = Date.now();
            certificate = {
              issuer: (c.issuer?.O as string) || (c.issuer?.CN as string) || "Unknown",
              subject: (c.subject?.CN as string) || "",
              validFrom: new Date(from).toISOString(),
              validTo: new Date(to).toISOString(),
              daysRemaining: Math.floor((to - now) / DAY),
              ageDays: Math.floor((now - from) / DAY),
              trusted: socket.authorized,
              error: socket.authorized ? undefined : String(socket.authorizationError ?? "untrusted"),
            };
          }
        }
        const address = socket.remoteAddress ?? "";
        // Headers are enough. Don't download the page body
        res.destroy();
        resolve({ status: res.statusCode ?? 0, headers: res.headers, address, certificate });
      },
    );
    req.on("error", reject);
    req.end();
  });
}

export async function probe(start: URL): Promise<ProbeResult> {
  const hops: Hop[] = [];
  const began = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let current = start;

  try {
    for (let i = 0; i <= MAX_REDIRECTS; i++) {
      const host = current.hostname.replace(/^\[|\]$/g, "");
      // IP literals skip DNS entirely, so check them directly
      if (isIP(host) && !isPublicIp(host)) {
        return { ok: false, reason: "blocked", message: "This link points to a private or reserved network address. For safety, CipherSight won't connect to it.", hops };
      }
      if (!["http:", "https:"].includes(current.protocol)) {
        return { ok: false, reason: "network", message: `Redirected to an unsupported ${current.protocol} link.`, hops };
      }

      const res = await requestOnce(current, controller.signal);
      const location = typeof res.headers.location === "string" ? res.headers.location : undefined;
      hops.push({ url: current.href, status: res.status, location });

      if (res.status >= 300 && res.status < 400 && location) {
        current = new URL(location, current);
        continue;
      }

      const headers: Record<string, string> = {};
      for (const [k, v] of Object.entries(res.headers)) {
        if (typeof v === "string") headers[k] = v;
        else if (Array.isArray(v)) headers[k] = v.join(", ");
      }
      return { ok: true, hops, finalUrl: current.href, finalStatus: res.status, address: res.address, headers, certificate: res.certificate, timingMs: Date.now() - began };
    }
    return { ok: false, reason: "too-many-redirects", message: `Stopped after ${MAX_REDIRECTS} redirects. Long redirect chains are a common way to hide a destination.`, hops };
  } catch (err) {
    const e = err as NodeJS.ErrnoException;
    if (e instanceof BlockedAddressError || e.code === "EBLOCKED") {
      return { ok: false, reason: "blocked", message: "The domain resolves to a private or internal network address. CipherSight won't connect to it, and real public websites don't do this.", hops };
    }
    if (e.code === "ENOTFOUND" || e.code === "EAI_AGAIN" || e.code === "ENODATA") {
      return { ok: false, reason: "dns", message: "This domain doesn't exist or has no DNS records. It may be newly taken down or never set up.", hops };
    }
    if (e.name === "AbortError" || e.code === "ABORT_ERR") {
      return { ok: false, reason: "timeout", message: `The site didn't respond within ${TIMEOUT_MS / 1000} seconds.`, hops };
    }
    return { ok: false, reason: "network", message: "Couldn't connect to the site.", hops };
  } finally {
    clearTimeout(timer);
  }
}
