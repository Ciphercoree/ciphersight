"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { ArrowRight, Check, CornerDownRight, Loader2, Lock, LockOpen, Radar, X } from "lucide-react";
import type { LinkReport } from "@/lib/link-report";
import type { Hop } from "@/lib/net/probe";
import { Gauge } from "@/components/ui/Gauge";
import { useToast } from "@/components/ui/Toast";
import { severityDot, VerdictBadge } from "./Verdict";

const examples = ["paypa1-secure-login.xyz/signin", "xn--pple-43d.com", "bit.ly/3", "http://github.com"];

const verdictCopy = {
  clean: { tone: "safe" as const, label: "No red flags found", gauge: "safe" as const },
  caution: { tone: "warn" as const, label: "Proceed with caution", gauge: "warn" as const },
  danger: { tone: "danger" as const, label: "High risk: don't open", gauge: "danger" as const },
};

export function LinkInspector() {
  const toast = useToast();
  const [url, setUrl] = useState("");
  const [probe, setProbe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<LinkReport | null>(null);

  async function inspect(target = url) {
    if (!target.trim()) {
      setError("Paste a link to inspect.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/inspect-link", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: target, probe }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Inspection failed.");
      setReport(data as LinkReport);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Inspection failed.";
      setError(msg);
      toast(msg, "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          inspect();
        }}
        className="crop rounded-3xl border border-line-strong bg-bg-elev p-6 md:p-8"
        noValidate
      >
        <label htmlFor="url" className="eyebrow">
          Suspicious link
        </label>
        <div className="mt-3 flex flex-col gap-3 md:flex-row">
          <input
            id="url"
            type="text"
            inputMode="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://…  or paste a domain"
            className="field flex-1"
            autoComplete="off"
            spellCheck={false}
            aria-invalid={!!error}
            aria-describedby={error ? "url-error" : "url-help"}
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-[10px] bg-signal px-7 py-3.5 text-sm font-medium text-signal-ink transition-opacity disabled:opacity-50"
          >
            {loading ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Radar size={16} aria-hidden />}
            {loading ? "Inspecting…" : "Inspect"}
          </button>
        </div>
        {error ? (
          <p id="url-error" role="alert" className="mt-3 text-sm text-danger">
            {error}
          </p>
        ) : (
          <p id="url-help" className="mt-3 text-xs text-muted">
            Your browser never opens the link. Our server fetches only the response headers, and blocks private network addresses.
          </p>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted">Try:</span>
            {examples.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => {
                  setUrl(ex);
                  inspect(ex);
                }}
                className="rounded-full border border-line px-3 py-1 font-mono text-xs text-muted transition-colors hover:border-signal hover:text-fg"
              >
                {ex}
              </button>
            ))}
          </div>
          <label className="flex cursor-pointer items-center gap-3 text-sm">
            <span>Live probe</span>
            <button
              type="button"
              role="switch"
              aria-checked={probe}
              onClick={() => setProbe((p) => !p)}
              className={`relative h-6 w-11 rounded-full border transition-colors ${probe ? "border-signal bg-signal" : "border-line-strong bg-bg-sunk"}`}
            >
              <motion.span
                layout
                transition={{ type: "spring", stiffness: 500, damping: 30 }}
                className={`absolute top-0.5 h-4.5 w-4.5 rounded-full ${probe ? "right-0.5 bg-signal-ink" : "left-0.5 bg-muted"}`}
              />
              <span className="sr-only">Follow redirects and check the certificate</span>
            </button>
          </label>
        </div>
      </form>

      <div aria-live="polite" aria-busy={loading}>
        <AnimatePresence mode="wait">
          {loading && <LoadingState key="loading" />}
          {!loading && report && <ReportView key={report.url + report.risk} report={report} />}
          {!loading && !report && <EmptyState key="empty" />}
        </AnimatePresence>
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid place-items-center rounded-3xl border border-dashed border-line-strong px-6 py-20 text-center">
      <Radar className="text-muted" size={28} aria-hidden />
      <p className="mt-4 font-display text-2xl italic">Nothing inspected yet.</p>
      <p className="mt-2 max-w-sm text-sm text-muted">Paste a link from an email, text or ad. You&apos;ll see how it&apos;s built, where it really goes, and what looks wrong.</p>
    </motion.div>
  );
}

function LoadingState() {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <div className="skeleton h-80 rounded-3xl" />
      <div className="space-y-3">
        <div className="skeleton h-20 rounded-2xl" />
        <div className="skeleton h-16 rounded-2xl" />
        <div className="skeleton h-16 rounded-2xl" />
        <p className="pt-2 font-mono text-xs text-muted caret">resolving dns · following redirects · reading certificate</p>
      </div>
    </motion.div>
  );
}

function ReportView({ report }: { report: LinkReport }) {
  const v = verdictCopy[report.verdict];
  const p = report.probe;
  const { anatomy: a } = report;

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        {/* Score */}
        <section aria-label="Risk score" className="crop flex flex-col items-center rounded-3xl border border-line-strong bg-bg-elev p-6">
          <Gauge value={report.risk} tone={v.gauge} label="Risk score" caption={`${report.signals.filter((s) => s.weight > 0).length} signals`} />
          <div className="mt-4">
            <VerdictBadge tone={v.tone}>{v.label}</VerdictBadge>
          </div>
          <p className="mt-4 text-center text-xs leading-relaxed text-muted">
            This is a heuristic score. A low score is not a guarantee: new phishing sites often look clean.
          </p>
        </section>

        {/* Anatomy + signals */}
        <section aria-labelledby="anatomy-title" className="crop rounded-3xl border border-line-strong bg-bg-elev p-6 md:p-8">
          <h2 id="anatomy-title" className="eyebrow">Anatomy</h2>
          <p className="mt-4 break-all font-mono text-lg leading-relaxed md:text-xl">
            <Part label="scheme" bad={a.protocol === "http"}>{a.protocol}://</Part>
            {a.userinfo && <Part label="decoy" bad>{a.userinfo}@</Part>}
            {a.subdomain && <Part label="subdomain">{a.subdomain}.</Part>}
            <Part label="domain" strong>{a.domain}</Part>
            {a.tld && <Part label="tld">.{a.tld}</Part>}
            {a.port && <Part label="port" bad>:{a.port}</Part>}
            <Part label="path">{a.path}</Part>
            {a.query && <Part label="query">{a.query.length > 40 ? a.query.slice(0, 40) + "…" : a.query}</Part>}
          </p>
          <p className="mt-3 text-sm text-muted">
            You are really visiting <strong className="text-fg">{report.unicodeHost ?? report.registrableDomain}</strong>
            {report.unicodeHost && <span> (encoded as {report.host})</span>}.
          </p>

          <h2 className="eyebrow mt-8">Signals</h2>
          {report.signals.length === 0 ? (
            <p className="mt-3 flex items-center gap-2 text-sm text-safe"><Check size={16} aria-hidden /> No suspicious patterns in this link.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {report.signals.map((s, i) => (
                <motion.li key={s.id + i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.06 * i }} className="flex gap-3 py-3.5">
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${severityDot[s.severity]}`} aria-hidden />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-medium">{s.title}</p>
                      <span className="font-mono text-[0.68rem] uppercase tracking-widest text-muted">{s.severity}{s.weight ? ` · +${s.weight}` : ""}</span>
                    </div>
                    <p className="mt-1 text-sm text-muted">{s.detail}</p>
                    {s.evidence && <code className="mt-2 inline-block break-all rounded bg-bg-sunk px-2 py-0.5 font-mono text-xs">{s.evidence}</code>}
                  </div>
                </motion.li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Probe */}
      {p.status === "skipped" && <p className="text-sm text-muted">Live probe was off: only the link&apos;s structure was analyzed.</p>}
      {p.status === "failed" && (
        <section className="rounded-3xl border border-line-strong bg-bg-elev p-6 text-sm">
          <h2 className="eyebrow">Live probe</h2>
          <p className="mt-3">{p.message}</p>
          {p.hops.length > 0 && <Hops hops={p.hops} />}
        </section>
      )}
      {p.status === "ok" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <section aria-labelledby="hops-title" className="rounded-3xl border border-line-strong bg-bg-elev p-6 lg:col-span-1">
            <h2 id="hops-title" className="eyebrow">Redirect chain</h2>
            <Hops hops={p.hops} />
            <p className="mt-4 font-mono text-xs text-muted">final {p.finalStatus} · {p.address} · {p.timingMs} ms</p>
          </section>

          <section aria-labelledby="cert-title" className="rounded-3xl border border-line-strong bg-bg-elev p-6">
            <h2 id="cert-title" className="eyebrow">Certificate</h2>
            {p.certificate ? (
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex items-center gap-2">
                  {p.certificate.trusted ? <Lock size={16} className="text-safe" aria-hidden /> : <LockOpen size={16} className="text-danger" aria-hidden />}
                  <span className="font-medium">{p.certificate.trusted ? "Trusted by browsers" : "Not trusted"}</span>
                </div>
                <Row k="Issued by" v={p.certificate.issuer} />
                <Row k="Issued to" v={p.certificate.subject} />
                <Row k="Age" v={`${p.certificate.ageDays} days`} />
                <Row k="Expires in" v={`${p.certificate.daysRemaining} days`} />
              </dl>
            ) : (
              <p className="mt-4 text-sm text-muted">No certificate: the final page isn&apos;t served over https.</p>
            )}
          </section>

          <section aria-labelledby="hdr-title" className="rounded-3xl border border-line-strong bg-bg-elev p-6">
            <h2 id="hdr-title" className="eyebrow">Security headers</h2>
            <p className="mt-2 text-xs text-muted">How carefully the site is configured. This is about the site&apos;s security hygiene, not proof of phishing.</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {p.headers.map((h) => (
                <li key={h.name} className="flex items-start gap-2" title={h.why}>
                  {h.present ? <Check size={15} className="mt-0.5 shrink-0 text-safe" aria-label="present" /> : <X size={15} className="mt-0.5 shrink-0 text-muted" aria-label="missing" />}
                  <span className={`font-mono text-xs ${h.present ? "" : "text-muted"}`}>{h.name}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </motion.div>
  );
}

function Part({ children, label, bad, strong }: { children: React.ReactNode; label: string; bad?: boolean; strong?: boolean }) {
  return (
    <span className="group relative" title={label}>
      <span className={`${bad ? "text-danger underline decoration-dotted underline-offset-4" : strong ? "text-signal" : "text-muted"} transition-colors group-hover:text-fg`}>{children}</span>
    </span>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-line pb-2">
      <dt className="text-muted">{k}</dt>
      <dd className="truncate text-right">{v}</dd>
    </div>
  );
}

function Hops({ hops }: { hops: Hop[] }) {
  return (
    <ol className="mt-4 space-y-3">
      {hops.map((h, i) => (
        <motion.li key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 * i }} className="flex gap-2 text-sm">
          {i === 0 ? <ArrowRight size={14} className="mt-1 shrink-0 text-muted" aria-hidden /> : <CornerDownRight size={14} className="mt-1 shrink-0 text-signal" aria-hidden />}
          <div className="min-w-0">
            <p className="break-all font-mono text-xs">{h.url}</p>
            <p className="font-mono text-[0.68rem] text-muted">HTTP {h.status}</p>
          </div>
        </motion.li>
      ))}
    </ol>
  );
}
