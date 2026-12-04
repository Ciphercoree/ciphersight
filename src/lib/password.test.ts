import { describe, expect, it } from "vitest";
import { analyzePassword, formatDuration, keyboardWalk, longestSequence, sha1Hex } from "./password";
import { generatePassphrase, WORDLIST } from "./passphrase";

describe("analyzePassword", () => {
  it("rates common passwords as very weak, even with leetspeak", () => {
    expect(analyzePassword("password").score).toBe(0);
    expect(analyzePassword("P@ssw0rd").score).toBeLessThanOrEqual(1);
    expect(analyzePassword("P@ssw0rd").findings.map((f) => f.id)).toContain("common");
  });
  it("penalises keyboard walks and sequences", () => {
    expect(keyboardWalk("xxqwertyxx")).toBe("qwerty");
    expect(longestSequence("ab1234cd")).toBe(4);
    expect(analyzePassword("Qwerty123!").score).toBeLessThanOrEqual(1);
  });
  it("rates long random-looking passphrases highly", () => {
    const r = analyzePassword("Glacier-Dahlia-Barley-Sandal-Globe-Harvest-64");
    expect(r.score).toBeGreaterThanOrEqual(3);
  });
  it("handles empty input", () => {
    expect(analyzePassword("")).toMatchObject({ length: 0, bits: 0, score: 0 });
  });
});

describe("formatDuration", () => {
  it("formats across scales", () => {
    expect(formatDuration(0.2)).toBe("instantly");
    expect(formatDuration(90)).toBe("1.5 minutes");
    expect(formatDuration(Infinity)).toMatch(/universe/);
  });
});

describe("sha1Hex", () => {
  it("matches the known SHA-1 of 'password'", async () => {
    expect(await sha1Hex("password")).toBe("5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8");
  });
});

describe("generatePassphrase", () => {
  it("produces the requested shape with honest entropy", () => {
    const { phrase, bits } = generatePassphrase({ words: 6, separator: "-", capitalize: true, addNumber: false });
    const parts = phrase.split("-");
    expect(parts).toHaveLength(6);
    expect(parts.every((w) => /^[A-Z][a-z]+$/.test(w))).toBe(true);
    expect(bits).toBe(Math.floor(6 * Math.log2(WORDLIST.length)));
  });
  it("uses a word list with no duplicates", () => {
    expect(new Set(WORDLIST).size).toBe(WORDLIST.length);
    expect(WORDLIST.length).toBeGreaterThanOrEqual(256);
  });
});
