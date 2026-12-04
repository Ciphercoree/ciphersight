import { domainToUnicode } from "node:url";
import { isIP } from "node:net";

export type Severity = "info" | "low" | "medium" | "high";

export type Signal = {
  id: string;
  title: string;
  detail: string;
  severity: Severity;
  /** Contribution to the 0–100 risk score. */
  weight: number;
  evidence?: string;
};

export type Anatomy = {
  protocol: string;
  userinfo: string | null;
  subdomain: string | null;
  domain: string;
  tld: string;
  port: string | null;
  path: string;
  query: string;
};

export type LexicalReport = {
  url: string;
  host: string;
  unicodeHost: string | null;
  registrableDomain: string;
  anatomy: Anatomy;
  signals: Signal[];
};

// Second-level suffixes where the registrable domain has three labels (example.co.uk)
const MULTI_SUFFIX = new Set([
  "co.uk", "org.uk", "ac.uk", "gov.uk", "me.uk", "com.au", "net.au", "org.au", "co.nz", "co.jp", "ne.jp",
  "com.br", "com.cn", "com.hk", "com.sg", "com.my", "com.ng", "co.za", "co.in", "net.in", "com.mx", "com.tr",
  "com.ar", "co.kr", "com.tw", "com.pk", "com.eg", "co.id", "com.ph", "com.vn",
]);

// TLDs that show up disproportionately in phishing and malware reports.
// Many legitimate sites use them too, so the weight is small.
const ABUSED_TLDS = new Set([
  "zip", "mov", "xyz", "top", "click", "tk", "ml", "ga", "cf", "gq", "work", "rest", "cam", "icu", "sbs",
  "cfd", "lol", "quest", "monster", "buzz", "country", "kim", "support", "live",
]);

const SHORTENERS = new Set([
  "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "buff.ly", "rebrand.ly", "cutt.ly",
  "shorturl.at", "tiny.cc", "rb.gy", "t.ly", "s.id", "lnkd.in", "bl.ink", "short.io",
]);

// Frequently impersonated brands → domains they actually operate.
const BRANDS: Record<string, string[]> = {
  paypal: ["paypal.com", "paypal.me"],
  apple: ["apple.com", "icloud.com"],
  icloud: ["icloud.com", "apple.com"],
  microsoft: ["microsoft.com", "live.com", "office.com", "microsoftonline.com", "outlook.com"],
  office365: ["office.com", "microsoft.com"],
  outlook: ["outlook.com", "live.com", "microsoft.com"],
  google: ["google.com", "gmail.com", "youtube.com"],
  gmail: ["gmail.com", "google.com"],
  amazon: ["amazon.com", "amazon.co.uk", "amazon.de", "amazon.in", "amazonaws.com"],
  netflix: ["netflix.com"],
  facebook: ["facebook.com", "fb.com", "meta.com"],
  instagram: ["instagram.com"],
  whatsapp: ["whatsapp.com", "whatsapp.net"],
  linkedin: ["linkedin.com"],
  dhl: ["dhl.com", "dhl.de"],
  fedex: ["fedex.com"],
  usps: ["usps.com"],
  coinbase: ["coinbase.com"],
  binance: ["binance.com"],
  metamask: ["metamask.io"],
  chase: ["chase.com"],
  wellsfargo: ["wellsfargo.com"],
  steam: ["steampowered.com", "steamcommunity.com"],
  dropbox: ["dropbox.com"],
  docusign: ["docusign.com", "docusign.net"],
};

const LURE_WORDS = ["login", "signin", "sign-in", "verify", "verification", "account", "secure", "update", "unlock", "confirm", "billing", "wallet", "password", "suspend", "recover", "support"];

const deLeet = (s: string) => s.replace(/0/g, "o").replace(/1/g, "l").replace(/3/g, "e").replace(/5/g, "s").replace(/rn/g, "m").replace(/vv/g, "w");

export function registrableDomain(host: string): string {
  if (isIP(host)) return host;
  const labels = host.split(".").filter(Boolean);
  if (labels.length <= 2) return labels.join(".");
  const lastTwo = labels.slice(-2).join(".");
  return MULTI_SUFFIX.has(lastTwo) ? labels.slice(-3).join(".") : lastTwo;
}

/** Accepts what people actually paste: bare domains, extra spaces, trailing punctuation. */
export function normalizeInput(raw: string): URL {
  let s = raw.trim().replace(/^[<("']+|[>)"'.,;]+$/g, "");
  // "host:port" looks like "scheme:" to the URL parser, so only treat it as a
  // scheme when it's followed by // or is a known non-web scheme.
  const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(s) || /^(javascript|data|vbscript|file|mailto|blob):/i.test(s);
  if (!hasScheme) s = `https://${s}`;
  const url = new URL(s);
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("Only http and https links can be inspected.");
  }
  if (!url.hostname) throw new Error("That link has no host name.");
  return url;
}

export function analyzeUrl(url: URL): LexicalReport {
  const signals: Signal[] = [];
  const host = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  const isIpHost = isIP(host) !== 0;
  const reg = registrableDomain(host);
  const regLabels = reg.split(".");
  const tld = isIpHost ? "" : regLabels.slice(1).join(".");
  const domainLabel = isIpHost ? host : regLabels[0];
  const sub = isIpHost ? "" : host.slice(0, Math.max(0, host.length - reg.length - 1));
  const unicode = host.includes("xn--") ? domainToUnicode(host) : null;
  const full = url.href;

  const anatomy: Anatomy = {
    protocol: url.protocol.replace(":", ""),
    userinfo: url.username ? decodeURIComponent(url.username) + (url.password ? ":•••" : "") : null,
    subdomain: sub || null,
    domain: domainLabel,
    tld,
    port: url.port || null,
    path: url.pathname,
    query: url.search,
  };

  if (url.protocol === "http:") {
    signals.push({ id: "no-tls", title: "Not encrypted (http)", detail: "Anything you type on this page can be read or changed in transit. Legitimate login and payment pages always use https.", severity: "medium", weight: 15, evidence: "http://" });
  }

  if (url.username) {
    signals.push({ id: "userinfo", title: "Hidden destination using an @ sign", detail: "Browsers ignore everything before the @, so the readable part at the start is a decoy and the real site comes after it.", severity: "high", weight: 35, evidence: `${url.username}@` });
  }

  if (isIpHost) {
    signals.push({ id: "ip-host", title: "Raw IP address instead of a domain", detail: "Real services almost never send people to bare IP addresses. It's a common way to avoid domain-reputation checks.", severity: "high", weight: 30, evidence: host });
  }

  if (unicode && unicode !== host) {
    const nonAscii = /[^\x00-\x7F]/.test(unicode);
    signals.push({ id: "punycode", title: "Internationalized (punycode) domain", detail: nonAscii ? `This domain displays as "${unicode}". Characters from other alphabets can look identical to Latin letters (а vs a). That's a classic homograph spoofing trick.` : "The domain uses punycode encoding.", severity: nonAscii ? "high" : "low", weight: nonAscii ? 28 : 5, evidence: unicode });
  }

  // Brand impersonation: brand name (or a digit-swapped version) on a domain the brand doesn't own
  const ownedByBrand = Object.values(BRANDS).some((list) => list.some((d) => reg === d || host.endsWith(`.${d}`)));
  if (!isIpHost && !ownedByBrand) {
    const tokens = deLeet(host).split(/[-.]/);
    for (const [brand, official] of Object.entries(BRANDS)) {
      const exactLabel = tokens.includes(brand);
      // "paypalsecure", "appleid-help": a token that starts with the brand
      const embedded = !exactLabel && brand.length >= 5 && tokens.some((t) => t.startsWith(brand) && t.length > brand.length);
      const swapped = (exactLabel || embedded) && !host.includes(brand);
      if (exactLabel || embedded) {
        signals.push({
          id: "brand",
          title: `Uses the name "${brand}" on a domain ${brand} doesn't own`,
          detail: `${capitalize(brand)} operates ${official.join(", ")}. This link points to ${reg}.${swapped ? " Characters were swapped (for example 1 for l, or 0 for o) to make it look right at a glance." : ""}`,
          severity: exactLabel || swapped ? "high" : "medium",
          weight: swapped ? 40 : exactLabel ? 35 : 20,
          evidence: host,
        });
        break;
      }
    }
  }

  const tldLast = tld.split(".").pop() ?? "";
  if (ABUSED_TLDS.has(tldLast)) {
    signals.push({ id: "tld", title: `".${tldLast}" domain ending`, detail: "This ending is cheap to register and appears disproportionately in phishing reports. Many honest sites use it too, so on its own it's only a weak signal.", severity: "low", weight: tldLast === "zip" || tldLast === "mov" ? 14 : 8, evidence: `.${tldLast}` });
  }

  if (SHORTENERS.has(reg) || SHORTENERS.has(host)) {
    signals.push({ id: "shortener", title: "Link shortener hides the real destination", detail: "You can't see where this goes until you click. The live probe below follows the redirect safely for you.", severity: "medium", weight: 15, evidence: host });
  }

  const subCount = sub ? sub.split(".").length : 0;
  if (subCount >= 3) {
    signals.push({ id: "deep-sub", title: `${subCount} levels of subdomains`, detail: "Long subdomain chains push the real domain off the edge of narrow phone address bars, so a familiar name at the start is all you see.", severity: "medium", weight: 10, evidence: sub });
  }

  const display = unicode ?? host; // count on the readable form, not the xn-- encoding
  const hyphens = (display.match(/-/g) ?? []).length;
  if (hyphens >= 3 || display.length > 45) {
    signals.push({ id: "long-host", title: "Unusually long or hyphenated domain", detail: "Domains like secure-login-account-update.example are built to look official while staying cheap and unclaimed.", severity: "low", weight: 7, evidence: host });
  }

  const lure = LURE_WORDS.filter((w) => (sub + " " + domainLabel + " " + url.pathname).toLowerCase().includes(w));
  if (lure.length >= 2 || (lure.length && signals.some((s) => s.id === "brand"))) {
    signals.push({ id: "lure", title: "Urgent account-action words", detail: `Words like ${lure.slice(0, 3).map((w) => `"${w}"`).join(", ")} in the address are typical of credential-harvesting pages.`, severity: "low", weight: 8, evidence: lure.join(", ") });
  }

  if (url.port && !["80", "443"].includes(url.port)) {
    signals.push({ id: "port", title: `Non-standard port :${url.port}`, detail: "Public websites almost always use the default ports. An unusual port can mean a hastily set-up or compromised server.", severity: "low", weight: 8, evidence: `:${url.port}` });
  }

  if (full.length > 180) {
    signals.push({ id: "long-url", title: "Very long URL", detail: "Long, noisy URLs can hide tracking parameters or a misleading destination.", severity: "info", weight: 3 });
  }

  if (/%[0-9a-f]{2}/i.test(url.hostname)) {
    signals.push({ id: "encoded-host", title: "Encoded characters in the domain", detail: "Percent-encoding in a host name has no legitimate purpose for visitors.", severity: "high", weight: 25 });
  }

  return { url: full, host, unicodeHost: unicode, registrableDomain: reg, anatomy, signals };
}

function capitalize(s: string) {
  return s[0].toUpperCase() + s.slice(1);
}

export function riskFromSignals(signals: Signal[]): { risk: number; verdict: "clean" | "caution" | "danger" } {
  const risk = Math.min(100, Math.round(signals.reduce((sum, s) => sum + s.weight, 0)));
  return { risk, verdict: risk < 20 ? "clean" : risk < 50 ? "caution" : "danger" };
}
