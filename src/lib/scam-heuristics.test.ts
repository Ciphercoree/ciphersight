import { describe, expect, it } from "vitest";
import { analyzeMessageHeuristically } from "./scam-heuristics";

describe("analyzeMessageHeuristically", () => {
  it("identifies a delivery-fee smishing text and quotes it", () => {
    const text = "USPS: Your package is on hold. Pay the $1.99 redelivery fee within 12 hours: https://usps-redelivery-help.top/track";
    const r = analyzeMessageHeuristically(text);
    expect(r.verdict).toBe("likely_scam");
    expect(r.scamType).toBe("Delivery scam");
    for (const f of r.redFlags) if (f.quote) expect(text).toContain(f.quote);
  });

  it("labels task-job scams", () => {
    const r = analyzeMessageHeuristically("Earn $300 per day by liking videos, no experience needed. Deposit in USDT required.");
    expect(r.verdict).toBe("likely_scam");
    expect(r.scamType).toBe("Job / task scam");
  });

  it("leaves ordinary correspondence alone", () => {
    const r = analyzeMessageHeuristically("Hi Sam, thanks for the meeting today. Does Thursday at 3pm still work? Cheers, Priya");
    expect(r.verdict).toBe("safe");
    expect(r.redFlags).toHaveLength(0);
  });

  it("flags requests for one-time codes", () => {
    const r = analyzeMessageHeuristically("Hi, I sent you a verification code by mistake, can you send it back to me please?");
    expect(r.redFlags.map((f) => f.title)).toContain("Asks for passwords, codes or personal details");
  });
});
