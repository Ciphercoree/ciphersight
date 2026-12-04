"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Copy, Eye, EyeOff, Loader2, RefreshCw, ShieldAlert, ShieldCheck, Wand2 } from "lucide-react";
import { analyzePassword, pwnedCount, sha1Hex } from "@/lib/password";
import { generatePassphrase, WORDLIST, type PassphraseOptions } from "@/lib/passphrase";
import { Gauge } from "@/components/ui/Gauge";
import { useToast } from "@/components/ui/Toast";

type Breach =
  | { state: "idle" }
  | { state: "loading" }
  | { state: "done"; count: number; candidates: number }
  | { state: "error"; message: string };

const scoreTone = ["danger", "danger", "warn", "safe", "safe"] as const;
const sevColor = { bad: "bg-danger", warn: "bg-warn", info: "bg-safe" };

export function PasswordLab() {
  const toast = useToast();
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [hashed, setHashed] = useState<{ pw: string; hash: string } | null>(null);
  const [breach, setBreach] = useState<Breach>({ state: "idle" });
  const abortRef = useRef<AbortController | null>(null);

  const analysis = useMemo(() => analyzePassword(pw), [pw]);
  // Only show a hash that belongs to the current input
  const hash = pw && hashed?.pw === pw ? hashed.hash : "";

  // Live local hash for the k-anonymity visual (never sent anywhere from here)
  useEffect(() => {
    if (!pw) return;
    let cancelled = false;
    const t = setTimeout(() => sha1Hex(pw).then((h) => !cancelled && setHashed({ pw, hash: h })), 120);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [pw]);

  // A changed password invalidates any previous breach result
  function updatePassword(next: string) {
    setPw(next);
    abortRef.current?.abort();
    setBreach({ state: "idle" });
  }

  async function checkBreach() {
    if (!pw) return;
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setBreach({ state: "loading" });
    try {
      const { count, candidates } = await pwnedCount(pw, ctrl.signal);
      setBreach({ state: "done", count, candidates });
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      setBreach({ state: "error", message: "Couldn't reach the breach database. Check your connection and try again." });
    }
  }

  const gaugeValue = pw ? Math.min(100, (analysis.bits / 90) * 100) : 0;
  const breached = breach.state === "done" && breach.count > 0;

  return (
    <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
      {/* ------------------------- Input + findings ------------------------- */}
      <section aria-labelledby="pw-input-label" className="crop rounded-3xl border border-line-strong bg-bg-elev p-6 md:p-8">
        <label id="pw-input-label" htmlFor="pw" className="eyebrow">
          Password to test
        </label>
        <div className="relative mt-3">
          <input
            id="pw"
            type={show ? "text" : "password"}
            value={pw}
            onChange={(e) => updatePassword(e.target.value)}
            className="field pr-14 text-lg"
            placeholder="Type a password…"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            data-1p-ignore
            data-lpignore="true"
            maxLength={256}
            aria-describedby="pw-privacy"
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute right-2 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-lg text-muted hover:text-fg"
            aria-label={show ? "Hide password" : "Show password"}
            aria-pressed={show}
          >
            {show ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
          </button>
        </div>
        <p id="pw-privacy" className="mt-3 text-xs text-muted">
          Analyzed on your device. Nothing is saved, and the password itself is never sent anywhere.
        </p>

        {/* k-anonymity visual */}
        <div className="mt-8 rounded-2xl border border-line bg-bg-sunk p-5 font-mono text-xs">
          <div className="flex items-center justify-between text-muted">
            <span>SHA-1 · computed locally</span>
            <span>{hash ? "40 hex chars" : "—"}</span>
          </div>
          <p className="mt-3 min-h-[2.6em] break-all text-[0.92rem] leading-relaxed" aria-live="off">
            {hash ? (
              <>
                <span className="rounded bg-signal px-1 text-signal-ink">{hash.slice(0, 5)}</span>
                <span className="text-muted">{hash.slice(5)}</span>
              </>
            ) : (
              <span className="text-muted/60">waiting for input</span>
            )}
          </p>
          <p className="mt-3 text-muted">
            Only the <span className="text-signal">highlighted 5 characters</span> are sent when you check for breaches.
          </p>
        </div>

        <button
          type="button"
          onClick={checkBreach}
          disabled={!pw || breach.state === "loading"}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-signal px-6 py-3.5 text-sm font-medium text-signal-ink transition-opacity disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
        >
          {breach.state === "loading" ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <ShieldAlert size={16} aria-hidden />}
          {breach.state === "loading" ? "Checking breach database…" : "Check known breaches"}
        </button>

        <div aria-live="polite" className="mt-4">
          <AnimatePresence mode="wait">
            {breach.state === "done" && (
              <motion.div
                key={breached ? "bad" : "ok"}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className={`flex gap-3 rounded-2xl border p-4 text-sm ${breached ? "border-danger/50 bg-danger/10" : "border-safe/40 bg-safe/10"}`}
              >
                {breached ? <ShieldAlert className="mt-0.5 shrink-0 text-danger" size={18} aria-hidden /> : <ShieldCheck className="mt-0.5 shrink-0 text-safe" size={18} aria-hidden />}
                <div>
                  <p className="font-medium">
                    {breached
                      ? `Found in data breaches ${breach.count.toLocaleString("en-US")} times.`
                      : "Not found in any known breach."}
                  </p>
                  <p className="mt-1 text-muted">
                    {breached
                      ? "Attackers use breach lists for credential stuffing. Stop using this password anywhere you still have it."
                      : `Compared locally against ${breach.candidates.toLocaleString("en-US")} breached hashes that share its prefix. A clean result doesn't make a weak password strong.`}
                  </p>
                </div>
              </motion.div>
            )}
            {breach.state === "error" && (
              <motion.p key="err" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-2xl border border-danger/50 p-4 text-sm text-danger" role="alert">
                {breach.message}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        {/* Findings */}
        <div className="mt-8">
          <h2 className="eyebrow mb-4">Findings</h2>
          {pw ? (
            analysis.findings.length ? (
              <ul className="space-y-3">
                <AnimatePresence initial={false}>
                  {analysis.findings.map((f) => (
                    <motion.li
                      key={f.id}
                      layout
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 8 }}
                      className="flex gap-3 border-b border-line pb-3"
                    >
                      <span className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${sevColor[f.severity]}`} aria-hidden />
                      <div>
                        <p className="text-sm font-medium">{f.label}</p>
                        <p className="mt-0.5 text-sm text-muted">{f.detail}</p>
                      </div>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            ) : (
              <p className="text-sm text-muted">No predictable patterns detected.</p>
            )
          ) : (
            <p className="text-sm text-muted">Start typing to see what an attacker would notice.</p>
          )}
        </div>
      </section>

      {/* ---------------------------- Meter + generator ---------------------------- */}
      <div className="flex flex-col gap-6">
        <section aria-label="Strength estimate" className="crop flex flex-col items-center rounded-3xl border border-line-strong bg-bg-elev p-6 md:p-8">
          <Gauge
            value={gaugeValue}
            tone={pw ? (breached ? "danger" : scoreTone[analysis.score]) : "muted"}
            label={pw ? (breached ? "Breached" : analysis.label) : "No input"}
            caption={pw ? `~${analysis.bits} bits of entropy` : undefined}
          />
          <dl className="mt-6 grid w-full grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line text-sm">
            <div className="bg-bg-elev p-4">
              <dt className="text-xs text-muted">Offline attack</dt>
              <dd className="mt-1 font-medium">{pw ? analysis.crack.offline : "—"}</dd>
            </div>
            <div className="bg-bg-elev p-4">
              <dt className="text-xs text-muted">Online attack</dt>
              <dd className="mt-1 font-medium">{pw ? analysis.crack.online : "—"}</dd>
            </div>
          </dl>
          <p className="mt-3 text-center text-[0.7rem] leading-relaxed text-muted">
            Estimates assume a fast unsalted hash at 10 billion guesses per second offline, and a
            rate-limited login at 10 guesses per second online. If the password is breached, these
            times don&apos;t apply: it can be guessed instantly.
          </p>
        </section>

        <PassphraseGenerator onUse={updatePassword} onCopy={() => toast("Passphrase copied to clipboard", "success")} />
      </div>
    </div>
  );
}

function PassphraseGenerator({ onUse, onCopy }: { onUse: (p: string) => void; onCopy: () => void }) {
  const [opts, setOpts] = useState<PassphraseOptions>({ words: 6, separator: "-", capitalize: true, addNumber: true });
  const [result, setResult] = useState<{ phrase: string; bits: number } | null>(null);
  const { words, separator: sep, capitalize: cap, addNumber: num } = opts;

  // Changing an option immediately produces a fresh passphrase
  const update = (patch: Partial<PassphraseOptions>) => {
    const next = { ...opts, ...patch };
    setOpts(next);
    setResult(generatePassphrase(next));
  };
  const regenerate = () => setResult(generatePassphrase(opts));

  // First passphrase is generated after mount: crypto randomness can't be server-rendered
  useEffect(() => {
    const id = requestAnimationFrame(() => setResult(generatePassphrase(opts)));
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section aria-labelledby="gen-title" className="crop rounded-3xl border border-line-strong bg-bg-elev p-6 md:p-8">
      <div className="flex items-center justify-between">
        <h2 id="gen-title" className="flex items-center gap-2 text-lg font-medium">
          <Wand2 size={18} className="text-signal" aria-hidden /> Passphrase generator
        </h2>
        <button type="button" onClick={regenerate} className="grid h-9 w-9 place-items-center rounded-full border border-line hover:border-signal hover:text-signal" aria-label="Generate a new passphrase">
          <RefreshCw size={15} aria-hidden />
        </button>
      </div>

      <output className="mt-5 block min-h-[3.5em] break-all rounded-2xl border border-line bg-bg-sunk p-4 font-mono text-[0.95rem]" aria-live="polite">
        {result?.phrase}
      </output>
      <p className="mt-2 font-mono text-xs text-muted">
        {result ? `${result.bits} bits · ${words} random words from ${WORDLIST.length}` : ""}
      </p>

      <div className="mt-5 space-y-4 text-sm">
        <label className="flex items-center justify-between gap-4">
          <span>Words: {words}</span>
          <input type="range" min={4} max={10} value={words} onChange={(e) => update({ words: Number(e.target.value) })} className="w-40 accent-[var(--signal)]" />
        </label>
        <label className="flex items-center justify-between gap-4">
          <span>Separator</span>
          <select value={sep} onChange={(e) => update({ separator: e.target.value })} className="rounded-lg border border-line-strong bg-bg-sunk px-3 py-1.5">
            <option value="-">hyphen  -</option>
            <option value=".">dot  .</option>
            <option value="_">underscore  _</option>
            <option value=" ">space</option>
          </select>
        </label>
        <label className="flex items-center justify-between">
          <span>Capitalize words</span>
          <input type="checkbox" checked={cap} onChange={(e) => update({ capitalize: e.target.checked })} className="h-4 w-4 accent-[var(--signal)]" />
        </label>
        <label className="flex items-center justify-between">
          <span>Add a number</span>
          <input type="checkbox" checked={num} onChange={(e) => update({ addNumber: e.target.checked })} className="h-4 w-4 accent-[var(--signal)]" />
        </label>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={async () => {
            if (!result) return;
            await navigator.clipboard.writeText(result.phrase);
            onCopy();
          }}
          className="inline-flex items-center gap-2 rounded-full border border-line-strong px-4 py-2 text-sm hover:border-fg"
        >
          <Copy size={14} aria-hidden /> Copy
        </button>
        <button type="button" onClick={() => result && onUse(result.phrase)} className="inline-flex items-center gap-2 rounded-full border border-line-strong px-4 py-2 text-sm hover:border-fg">
          Test it above
        </button>
      </div>
    </section>
  );
}
