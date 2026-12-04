/**
 * Password strength analysis. Pure functions that run entirely in the browser.
 *
 * Simple "add up the character classes" meters reward P@ssw0rd!. This analyzer
 * instead estimates how many guesses an attacker needs, penalising the patterns
 * that real cracking tools try first: common passwords, keyboard walks,
 * sequences, repeats, years and leetspeak substitutions.
 */

export type Finding = { id: string; label: string; detail: string; severity: "info" | "warn" | "bad" };

export type Analysis = {
  length: number;
  pool: number;
  /** log2 of the estimated number of guesses an attacker needs. */
  bits: number;
  score: 0 | 1 | 2 | 3 | 4;
  label: "Very weak" | "Weak" | "Fair" | "Strong" | "Excellent";
  crack: { offline: string; online: string };
  findings: Finding[];
};

// A small sample of the most-used passwords from public breach corpora.
const COMMON = new Set([
  "123456", "password", "12345678", "qwerty", "123456789", "12345", "1234", "111111", "1234567",
  "dragon", "123123", "baseball", "abc123", "football", "monkey", "letmein", "696969", "shadow",
  "master", "666666", "qwertyuiop", "123321", "mustang", "1234567890", "michael", "654321",
  "superman", "1qaz2wsx", "7777777", "121212", "000000", "qazwsx", "123qwe", "killer", "trustno1",
  "jordan", "jennifer", "zxcvbnm", "asdfgh", "hunter", "buster", "soccer", "harley", "batman",
  "andrew", "tigger", "sunshine", "iloveyou", "2000", "charlie", "robert", "thomas", "hockey",
  "ranger", "daniel", "starwars", "klaster", "112233", "george", "computer", "michelle", "jessica",
  "pepper", "1111", "zxcvbn", "555555", "11111111", "131313", "freedom", "777777", "pass",
  "maggie", "159753", "aaaaaa", "ginger", "princess", "joshua", "cheese", "amanda", "summer",
  "love", "ashley", "nicole", "chelsea", "biteme", "matthew", "access", "yankees", "987654321",
  "dallas", "austin", "thunder", "taylor", "matrix", "admin", "welcome", "login", "passw0rd",
  "password1", "password123", "qwerty123", "iloveyou1", "princess1", "welcome1", "admin123",
  "letmein1", "monkey1", "football1", "abc12345", "secret", "changeme", "default", "root", "test",
]);

const DICTIONARY = [
  "password", "admin", "welcome", "login", "dragon", "monkey", "master", "shadow", "sunshine",
  "princess", "football", "baseball", "soccer", "summer", "winter", "spring", "autumn", "love",
  "secret", "freedom", "hello", "money", "computer", "internet", "security", "qwerty", "letmein",
  "superman", "batman", "iloveyou", "trustno", "starwars", "pokemon", "google", "apple", "samsung",
  "facebook", "instagram", "cookie", "chocolate", "flower", "angel", "tiger", "lion", "eagle",
];

const KEYBOARD_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm", "1234567890", "1qaz2wsx3edc", "qazwsxedc"];

const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s", "!": "i" };

export function charPool(pw: string): number {
  let pool = 0;
  if (/[a-z]/.test(pw)) pool += 26;
  if (/[A-Z]/.test(pw)) pool += 26;
  if (/[0-9]/.test(pw)) pool += 10;
  if (/[^a-zA-Z0-9]/.test(pw)) pool += 33;
  // Non-ASCII characters (accents, emoji, other scripts) widen the pool a lot
  if (/[^\x00-\x7F]/.test(pw)) pool += 100;
  return pool;
}

const deLeet = (s: string) => s.toLowerCase().replace(/[013457@$!]/g, (c) => LEET[c] ?? c);

/** Length of the longest run of ascending/descending neighbours, e.g. "abcd" or "9876". */
export function longestSequence(pw: string): number {
  let best = 1;
  let run = 1;
  let dir = 0;
  for (let i = 1; i < pw.length; i++) {
    const d = pw.charCodeAt(i) - pw.charCodeAt(i - 1);
    if ((d === 1 || d === -1) && (run === 1 || d === dir)) {
      run++;
      dir = d;
    } else {
      run = d === 1 || d === -1 ? 2 : 1;
      dir = d;
    }
    best = Math.max(best, run);
  }
  return pw.length ? best : 0;
}

/** Longest substring (3+) found along a keyboard row, either direction. */
export function keyboardWalk(pw: string): string | null {
  const lower = pw.toLowerCase();
  let found: string | null = null;
  for (const row of KEYBOARD_ROWS) {
    const rev = [...row].reverse().join("");
    for (let len = Math.min(lower.length, row.length); len >= 4; len--) {
      for (let i = 0; i + len <= lower.length; i++) {
        const sub = lower.slice(i, i + len);
        if ((row.includes(sub) || rev.includes(sub)) && (!found || sub.length > found.length)) found = sub;
      }
    }
  }
  return found;
}

export function formatDuration(seconds: number): string {
  if (!isFinite(seconds) || seconds > 1e15 * 31557600) return "longer than the universe has existed";
  if (seconds < 1) return "instantly";
  const units: [number, string][] = [
    [31557600 * 1e9, "billion years"],
    [31557600 * 1e6, "million years"],
    [31557600 * 1000, "thousand years"],
    [31557600 * 100, "centuries"],
    [31557600, "years"],
    [2629800, "months"],
    [86400, "days"],
    [3600, "hours"],
    [60, "minutes"],
    [1, "seconds"],
  ];
  for (const [size, name] of units) {
    if (seconds >= size) {
      const v = seconds / size;
      if (name === "centuries") return `${Math.round(v)} centuries`;
      return `${v < 10 ? v.toFixed(1).replace(/\.0$/, "") : Math.round(v).toLocaleString("en-US")} ${name}`;
    }
  }
  return "instantly";
}

export function analyzePassword(pw: string): Analysis {
  const findings: Finding[] = [];
  const length = [...pw].length;
  const pool = charPool(pw);
  let bits = length && pool ? length * Math.log2(pool) : 0;

  const lower = pw.toLowerCase();
  const plain = deLeet(pw);

  if (COMMON.has(lower) || COMMON.has(plain)) {
    bits = Math.min(bits, 10);
    findings.push({ id: "common", label: "One of the most common passwords", detail: "It's at the top of every cracking wordlist and would be guessed in the first seconds.", severity: "bad" });
  }

  const word = DICTIONARY.find((w) => plain.includes(w));
  if (word && !findings.some((f) => f.id === "common")) {
    // the dictionary word is worth ~ 12 bits, not length*log2(pool)
    const saved = word.length * Math.log2(pool || 1) - 12;
    bits -= Math.max(0, saved);
    const leeted = !lower.includes(word);
    findings.push({
      id: "dictionary",
      label: leeted ? `Disguised dictionary word: "${word}"` : `Contains a dictionary word: "${word}"`,
      detail: leeted
        ? "Swaps like @→a, 0→o and 3→e are among the first rules cracking tools try, so they add almost no strength."
        : "Attackers try word lists before random guesses, so the word counts for much less than its length suggests.",
      severity: "warn",
    });
  }

  const walk = keyboardWalk(pw);
  if (walk) {
    bits -= walk.length * Math.log2(pool || 1) - 6;
    findings.push({ id: "keyboard", label: `Keyboard pattern: "${walk}"`, detail: "Rows of neighbouring keys are a well-known pattern and are tried early.", severity: "warn" });
  }

  const seq = longestSequence(pw);
  if (seq >= 4 && !walk) {
    bits -= (seq - 1) * Math.log2(pool || 1) - 4;
    findings.push({ id: "sequence", label: "Contains a sequence", detail: `A run of ${seq} consecutive characters (like "abcd" or "4321") is predictable.`, severity: "warn" });
  }

  const repeat = /(.)\1{2,}/.exec(pw);
  if (repeat) {
    bits -= (repeat[0].length - 1) * Math.log2(pool || 1);
    findings.push({ id: "repeat", label: "Repeated characters", detail: `"${repeat[0]}" adds length but almost no unpredictability.`, severity: "warn" });
  }

  if (/(19|20)\d{2}/.test(pw)) {
    bits -= 6;
    findings.push({ id: "year", label: "Contains a year", detail: "Years (birthdays, anniversaries) are a small, well-known search space.", severity: "info" });
  }

  if (length > 0 && length < 12) {
    findings.push({ id: "short", label: "Shorter than 12 characters", detail: "Length matters most. Each extra character multiplies the work an attacker needs.", severity: length < 8 ? "bad" : "warn" });
  }

  if (length >= 16 && pool >= 26 && !findings.some((f) => f.severity !== "info")) {
    findings.push({ id: "long", label: "Good length", detail: "16+ characters without obvious patterns is excellent.", severity: "info" });
  }

  bits = Math.max(0, Math.min(bits, length * 8));

  // Guesses = 2^bits; expected time = half the space.
  const guesses = Math.pow(2, bits) / 2;
  // Offline: fast unsalted hash on GPU rigs (~10 billion guesses/s).
  // Online: a rate-limited login form (~10 guesses/s).
  const crack = { offline: formatDuration(guesses / 1e10), online: formatDuration(guesses / 10) };

  const score: Analysis["score"] = bits < 28 ? 0 : bits < 40 ? 1 : bits < 60 ? 2 : bits < 80 ? 3 : 4;
  const label = (["Very weak", "Weak", "Fair", "Strong", "Excellent"] as const)[score];

  return { length, pool, bits: Math.round(bits), score, label, crack, findings };
}

/* ------------------------------ Breach check ----------------------------- */

export async function sha1Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-1", data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
}

/**
 * k-anonymity lookup against Have I Been Pwned's Pwned Passwords range API.
 * Only the first 5 hex characters of the SHA-1 hash leave the device. The
 * response lists every suffix sharing that prefix (with padding), and the
 * match happens locally.
 */
export async function pwnedCount(password: string, signal?: AbortSignal): Promise<{ count: number; hash: string; candidates: number }> {
  const hash = await sha1Hex(password);
  const prefix = hash.slice(0, 5);
  const suffix = hash.slice(5);
  const res = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
    headers: { "Add-Padding": "true" },
    signal,
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Breach service responded with ${res.status}`);
  const body = await res.text();
  let count = 0;
  let candidates = 0;
  for (const line of body.split("\n")) {
    const [s, c] = line.trim().split(":");
    const n = Number(c);
    if (!s || !n) continue; // padding rows have a count of 0
    candidates++;
    if (s === suffix) count = n;
  }
  return { count, hash, candidates };
}
