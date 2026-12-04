"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { Bot, CheckSquare, Cpu, Loader2, ScanSearch, Sparkles } from "lucide-react";
import type { MessageReport } from "@/lib/message-report";
import { useToast } from "@/components/ui/Toast";
import { VerdictBadge } from "./Verdict";

const SAMPLES = [
  {
    label: "Parcel text",
    text: "USPS: Your package is on hold due to an incomplete address. Pay the $1.99 redelivery fee within 12 hours or it will be returned to sender: https://usps-redelivery-help.top/track",
  },
  {
    label: "Job offer",
    text: "Hello! We found your profile and want to offer a part-time remote job. Earn $300 per day by liking videos, no experience needed. To start, contact our HR on WhatsApp. A small deposit in USDT is required to activate your account.",
  },
  {
    label: "Normal note",
    text: "Hi Sam, thanks for the meeting today. I've attached the slides we discussed to the shared drive. Let me know if Thursday at 3pm still works for the follow-up. Cheers, Priya",
  },
];

const verdicts = {
  safe: { tone: "safe" as const, label: "Looks legitimate", bar: "bg-safe" },
  suspicious: { tone: "warn" as const, label: "Suspicious", bar: "bg-warn" },
  likely_scam: { tone: "danger" as const, label: "Likely a scam", bar: "bg-danger" },
};

const sevStyle = { high: "border-danger/50 text-danger", medium: "border-warn/50 text-warn", low: "border-line-strong text-muted" };

export function MessageAnalyzer() {
  const toast = useToast();
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<{ data: MessageReport; text: string } | null>(null);
  const [ai, setAi] = useState<boolean | null>(null);

  useEffect(() => {
    fetch("/api/analyze-message")
      .then((r) => r.json())
      .then((d) => setAi(Boolean(d.ai)))
      .catch(() => setAi(false));
  }, []);

  async function analyze(input = text) {
    setError(null);
    if (input.trim().length < 12) {
      setError("Paste a little more of the message so there's something to analyze.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/analyze-message", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: input }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Analysis failed.");
      setReport({ data, text: input });
      if (data.note) toast(data.note, "info");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Analysis failed.";
      setError(msg);
      toast(msg, "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          analyze();
        }}
        className="crop flex flex-col rounded-3xl border border-line-strong bg-bg-elev p-6 md:p-8"
        noValidate
      >
        <div className="flex items-center justify-between gap-4">
          <label htmlFor="msg" className="eyebrow">
            Message to analyze
          </label>
          <EngineBadge ai={ai} />
        </div>
        <textarea
          id="msg"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={11}
          maxLength={8000}
          placeholder="Paste the email, SMS or DM here, including any links…"
          className="field mt-3 resize-y font-sans leading-relaxed"
          aria-invalid={!!error}
          aria-describedby="msg-help"
        />
        <div className="mt-2 flex justify-between font-mono text-xs text-muted">
          <span id="msg-help">{error ? <span role="alert" className="text-danger">{error}</span> : "Remove personal details you don't want to share."}</span>
          <span>{text.length.toLocaleString("en-US")} / 8,000</span>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted">Samples:</span>
          {SAMPLES.map((s) => (
            <button
              key={s.label}
              type="button"
              onClick={() => {
                setText(s.text);
                analyze(s.text);
              }}
              className="rounded-full border border-line px-3 py-1 text-xs text-muted transition-colors hover:border-signal hover:text-fg"
            >
              {s.label}
            </button>
          ))}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-signal px-6 py-3.5 text-sm font-medium text-signal-ink transition-opacity disabled:opacity-50"
        >
          {loading ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <ScanSearch size={16} aria-hidden />}
          {loading ? (ai ? "Claude is reading the message…" : "Analyzing…") : "Analyze message"}
        </button>

        <p className="mt-4 text-xs leading-relaxed text-muted">
          {ai
            ? "With the AI engine on, your text is sent to Anthropic's API for analysis. CipherSight itself doesn't store it."
            : "The rule-based engine runs on our server, and nothing is stored."}
        </p>
      </form>

      <div aria-live="polite" aria-busy={loading}>
        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div key="l" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3">
              <div className="skeleton h-40 rounded-3xl" />
              <div className="skeleton h-24 rounded-2xl" />
              <div className="skeleton h-24 rounded-2xl" />
            </motion.div>
          ) : report ? (
            <ReportView key={report.text} report={report.data} text={report.text} />
          ) : (
            <motion.div key="e" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid h-full min-h-80 place-items-center rounded-3xl border border-dashed border-line-strong p-8 text-center">
              <div>
                <Sparkles className="mx-auto text-muted" size={26} aria-hidden />
                <p className="mt-4 font-display text-2xl italic">Paste it. Don&apos;t click it.</p>
                <p className="mt-2 max-w-sm text-sm text-muted">You&apos;ll get a verdict, the exact lines that gave it away and what to do next.</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function EngineBadge({ ai }: { ai: boolean | null }) {
  if (ai === null) return <span className="skeleton h-6 w-28" />;
  return ai ? (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-signal/50 px-2.5 py-1 font-mono text-[0.68rem] uppercase tracking-wider text-signal">
      <Bot size={13} aria-hidden /> Claude engine
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-line-strong px-2.5 py-1 font-mono text-[0.68rem] uppercase tracking-wider text-muted" title="Add ANTHROPIC_API_KEY to enable AI analysis">
      <Cpu size={13} aria-hidden /> Rule engine
    </span>
  );
}

function ReportView({ report, text }: { report: MessageReport; text: string }) {
  const v = verdicts[report.verdict];
  const segments = useMemo(() => highlight(text, report.redFlags.map((f) => f.quote).filter(Boolean) as string[]), [text, report]);

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} className="space-y-6">
      <section aria-label="Verdict" className="crop rounded-3xl border border-line-strong bg-bg-elev p-6 md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <VerdictBadge tone={v.tone}>{v.label}</VerdictBadge>
          <span className="font-mono text-xs text-muted">
            {report.engine === "claude" ? "Analyzed by Claude" : "Rule-based analysis"}
          </span>
        </div>
        {report.scamType && <p className="mt-5 font-display text-3xl italic">{report.scamType}</p>}
        <p className="mt-3 leading-relaxed">{report.summary}</p>
        <div className="mt-6">
          <div className="flex justify-between text-xs text-muted">
            <span>Confidence</span>
            <span className="font-mono">{report.confidence}%</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-bg-sunk" role="meter" aria-valuenow={report.confidence} aria-valuemin={0} aria-valuemax={100} aria-label="Confidence">
            <motion.div className={`h-full rounded-full ${v.bar}`} initial={{ width: 0 }} animate={{ width: `${report.confidence}%` }} transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }} />
          </div>
        </div>
        {report.note && <p className="mt-4 rounded-xl border border-line p-3 text-xs text-muted">{report.note}</p>}
      </section>

      {report.redFlags.length > 0 && (
        <section aria-labelledby="flags-title" className="rounded-3xl border border-line-strong bg-bg-elev p-6 md:p-8">
          <h2 id="flags-title" className="eyebrow">Red flags · {report.redFlags.length}</h2>
          <ol className="mt-4 space-y-4">
            {report.redFlags.map((f, i) => (
              <motion.li key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.08 * i }} className="border-b border-line pb-4 last:border-0">
                <div className="flex items-center gap-3">
                  <span className={`rounded-full border px-2 py-0.5 font-mono text-[0.65rem] uppercase tracking-wider ${sevStyle[f.severity]}`}>{f.severity}</span>
                  <p className="font-medium">{f.title}</p>
                </div>
                {f.quote && <blockquote className="mt-2 border-l-2 border-danger/60 pl-3 text-sm italic text-fg/85">&ldquo;{f.quote}&rdquo;</blockquote>}
                <p className="mt-2 text-sm text-muted">{f.explanation}</p>
              </motion.li>
            ))}
          </ol>
        </section>
      )}

      {segments.some((s) => s.hit) && (
        <section aria-labelledby="annotated-title" className="rounded-3xl border border-line-strong bg-bg-sunk p-6 md:p-8">
          <h2 id="annotated-title" className="eyebrow">Annotated message</h2>
          <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed">
            {segments.map((s, i) =>
              s.hit ? (
                <mark key={i} className="rounded bg-danger/20 px-0.5 text-fg underline decoration-danger/60 decoration-wavy underline-offset-4">
                  {s.text}
                </mark>
              ) : (
                <span key={i} className="text-muted">{s.text}</span>
              ),
            )}
          </p>
        </section>
      )}

      <section aria-labelledby="actions-title" className="rounded-3xl border border-line-strong bg-bg-elev p-6 md:p-8">
        <h2 id="actions-title" className="eyebrow">What to do</h2>
        <ul className="mt-4 space-y-3">
          {report.actions.map((a, i) => (
            <li key={i} className="flex gap-3 text-sm">
              <CheckSquare size={16} className="mt-0.5 shrink-0 text-signal" aria-hidden />
              {a}
            </li>
          ))}
        </ul>
      </section>
    </motion.div>
  );
}

/** Split text into plain/highlighted segments for each quoted red flag (case-insensitive). */
function highlight(text: string, quotes: string[]): { text: string; hit: boolean }[] {
  const ranges: [number, number][] = [];
  const lower = text.toLowerCase();
  for (const q of quotes) {
    const i = lower.indexOf(q.toLowerCase());
    if (i !== -1) ranges.push([i, i + q.length]);
  }
  ranges.sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else merged.push([...r]);
  }
  const out: { text: string; hit: boolean }[] = [];
  let pos = 0;
  for (const [a, b] of merged) {
    if (a > pos) out.push({ text: text.slice(pos, a), hit: false });
    out.push({ text: text.slice(a, b), hit: true });
    pos = b;
  }
  if (pos < text.length) out.push({ text: text.slice(pos), hit: false });
  return out;
}
