import { z } from "zod";
import { analyzeUrl, normalizeInput, registrableDomain, riskFromSignals, type Signal } from "@/lib/url-analysis";
import { probe } from "@/lib/net/probe";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import type { HeaderCheck, LinkReport } from "@/lib/link-report";

const Body = z.object({
  url: z.string().trim().min(1, "Paste a link to inspect.").max(2048, "That link is too long."),
  probe: z.boolean().default(true),
});

const SECURITY_HEADERS: { name: string; why: string }[] = [
  { name: "strict-transport-security", why: "Forces browsers to always use https." },
  { name: "content-security-policy", why: "Limits which scripts can run. The main defense against injected code." },
  { name: "x-content-type-options", why: "Stops browsers from guessing file types in unsafe ways." },
  { name: "referrer-policy", why: "Controls how much of your browsing history leaks to other sites." },
  { name: "permissions-policy", why: "Restricts access to the camera, microphone, location and other features." },
  { name: "x-frame-options", why: "Prevents the page from being embedded invisibly (clickjacking)." },
];

export async function POST(req: Request) {
  const limited = rateLimit(`link:${clientIp(req)}`, 20, 60_000);
  if (!limited.ok) {
    return Response.json(
      { error: `Too many checks. Try again in ${limited.retryAfter}s.` },
      { status: 429, headers: { "retry-after": String(limited.retryAfter) } },
    );
  }

  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch (e) {
    const msg = e instanceof z.ZodError ? e.issues[0]?.message : "Invalid request.";
    return Response.json({ error: msg }, { status: 400 });
  }

  let url: URL;
  try {
    url = normalizeInput(body.url);
  } catch (e) {
    return Response.json({ error: e instanceof Error && e.message.startsWith("Only") ? e.message : "That doesn't look like a valid link." }, { status: 400 });
  }

  const lexical = analyzeUrl(url);
  const signals: Signal[] = [...lexical.signals];
  let probeOut: LinkReport["probe"] = { status: "skipped" };

  if (body.probe) {
    const result = await probe(url);
    if (!result.ok) {
      probeOut = { status: "failed", message: result.message, hops: result.hops };
      if (result.reason === "blocked") signals.push({ id: "private-address", title: "Points to a private network address", detail: result.message, severity: "high", weight: 30 });
      if (result.reason === "dns") signals.push({ id: "no-dns", title: "Domain doesn't resolve", detail: result.message, severity: "medium", weight: 15 });
      if (result.reason === "too-many-redirects") signals.push({ id: "redirects", title: "Excessive redirects", detail: result.message, severity: "medium", weight: 15 });
    } else {
      const startReg = lexical.registrableDomain;
      const final = new URL(result.finalUrl);
      const finalReg = registrableDomain(final.hostname);

      if (result.hops.length > 1 && finalReg !== startReg) {
        const finalLex = analyzeUrl(final);
        signals.push({
          id: "cross-redirect",
          title: "Redirects to a different website",
          detail: `This link sends you to ${final.hostname}. Make sure that's where you meant to go.`,
          severity: finalLex.signals.some((s) => s.severity === "high") ? "high" : "low",
          weight: 6,
          evidence: `${startReg} → ${finalReg}`,
        });
        // Judge the real destination too, not just the wrapper
        for (const s of finalLex.signals) {
          if (!signals.some((x) => x.id === s.id)) signals.push({ ...s, title: `Destination: ${s.title}` });
        }
      }

      // http:// that immediately upgrades to https on the same site isn't a real risk
      const noTls = signals.find((s) => s.id === "no-tls");
      if (noTls && final.protocol === "https:" && finalReg === startReg) {
        Object.assign(noTls, { title: "Starts on http, upgrades to https", detail: "The site redirected to an encrypted connection right away. Still, prefer typing https:// links.", severity: "info", weight: 0 });
      }

      const cert = result.certificate;
      if (cert) {
        if (!cert.trusted) {
          signals.push({ id: "bad-cert", title: "Certificate is not trusted", detail: `Browsers would show a security warning here (${cert.error}). Never enter information on a page like this.`, severity: "high", weight: 30 });
        } else if (cert.ageDays <= 7) {
          signals.push({ id: "fresh-cert", title: `Certificate issued ${cert.ageDays === 0 ? "today" : `${cert.ageDays} day${cert.ageDays === 1 ? "" : "s"} ago`}`, detail: "Phishing sites are usually set up and torn down within days. A brand-new certificate on an unfamiliar domain is worth noticing.", severity: "low", weight: 8 });
        }
        if (cert.daysRemaining < 0) {
          signals.push({ id: "expired-cert", title: "Certificate has expired", detail: "The site's security certificate is no longer valid.", severity: "high", weight: 20 });
        }
      }

      if (result.finalStatus >= 400) {
        signals.push({ id: "status", title: `Page responded with error ${result.finalStatus}`, detail: "The page may have been taken down, or it may be blocking automated checks.", severity: "info", weight: 0 });
      }

      const headers: HeaderCheck[] = SECURITY_HEADERS.map((h) => ({
        name: h.name,
        why: h.why,
        present: h.name === "x-frame-options"
          ? "x-frame-options" in result.headers || /frame-ancestors/i.test(result.headers["content-security-policy"] ?? "")
          : h.name in result.headers,
      }));

      probeOut = {
        status: "ok",
        hops: result.hops,
        finalUrl: result.finalUrl,
        finalStatus: result.finalStatus,
        address: result.address,
        certificate: cert,
        headers,
        timingMs: result.timingMs,
      };
    }
  }

  const order = { high: 0, medium: 1, low: 2, info: 3 } as const;
  signals.sort((a, b) => order[a.severity] - order[b.severity] || b.weight - a.weight);
  const { risk, verdict } = riskFromSignals(signals);

  const report: LinkReport = {
    input: body.url,
    url: lexical.url,
    host: lexical.host,
    unicodeHost: lexical.unicodeHost,
    registrableDomain: lexical.registrableDomain,
    anatomy: lexical.anatomy,
    risk,
    verdict,
    signals,
    probe: probeOut,
  };

  return Response.json(report, { headers: { "cache-control": "no-store" } });
}
