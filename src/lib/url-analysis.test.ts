import { describe, expect, it } from "vitest";
import { analyzeUrl, normalizeInput, registrableDomain, riskFromSignals } from "./url-analysis";

const ids = (input: string) => analyzeUrl(normalizeInput(input)).signals.map((s) => s.id);

describe("normalizeInput", () => {
  it("adds https to bare domains, including host:port", () => {
    expect(normalizeInput("example.com").href).toBe("https://example.com/");
    expect(normalizeInput("localhost:3000").hostname).toBe("localhost");
  });
  it("strips wrapping punctuation people paste", () => {
    expect(normalizeInput("<https://example.com/a>.").href).toBe("https://example.com/a");
  });
  it("rejects non-web schemes", () => {
    expect(() => normalizeInput("javascript:alert(1)")).toThrow(/Only http/);
    expect(() => normalizeInput("file:///etc/passwd")).toThrow(/Only http/);
  });
});

describe("registrableDomain", () => {
  it("handles multi-part public suffixes", () => {
    expect(registrableDomain("login.bbc.co.uk")).toBe("bbc.co.uk");
    expect(registrableDomain("a.b.example.com")).toBe("example.com");
  });
});

describe("analyzeUrl", () => {
  it("finds nothing on a plain https domain", () => {
    expect(ids("https://example.com")).toEqual([]);
  });
  it("does not flag brands on their own domains", () => {
    expect(ids("https://accounts.google.com/signin")).not.toContain("brand");
    expect(ids("https://www.paypal.com/signin")).not.toContain("brand");
  });
  it("flags digit-swapped brand look-alikes", () => {
    const s = analyzeUrl(normalizeInput("paypa1-secure-login.xyz/signin")).signals;
    const brand = s.find((x) => x.id === "brand");
    expect(brand?.severity).toBe("high");
    expect(s.map((x) => x.id)).toEqual(expect.arrayContaining(["tld", "lure"]));
  });
  it("does not flag ordinary words that merely contain a brand", () => {
    expect(ids("https://purchase-orders.com")).not.toContain("brand");
  });
  it("decodes punycode homographs", () => {
    const r = analyzeUrl(normalizeInput("xn--pple-43d.com"));
    expect(r.unicodeHost).toBe("аpple.com");
    expect(r.signals.find((s) => s.id === "punycode")?.severity).toBe("high");
  });
  it("catches the @ decoy trick and raw IPs", () => {
    expect(ids("https://google.com@evil.example.net/")).toContain("userinfo");
    expect(ids("http://203.0.113.9/login")).toEqual(expect.arrayContaining(["ip-host", "no-tls"]));
  });
  it("flags shorteners", () => {
    expect(ids("bit.ly/abc")).toContain("shortener");
  });
});

describe("riskFromSignals", () => {
  it("caps at 100 and maps verdicts", () => {
    expect(riskFromSignals([]).verdict).toBe("clean");
    const big = Array.from({ length: 10 }, (_, i) => ({ id: String(i), title: "", detail: "", severity: "high" as const, weight: 30 }));
    expect(riskFromSignals(big)).toEqual({ risk: 100, verdict: "danger" });
  });
});
