"use client";

import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useRef } from "react";
import { ArrowUpRight, KeyRound, Link2, MessageSquareWarning } from "lucide-react";

type Tool = {
  n: string;
  href: string;
  title: string;
  italic: string;
  body: string;
  icon: typeof KeyRound;
  visual: React.ReactNode;
};

const tools: Tool[] = [
  {
    n: "01",
    href: "/lab/password",
    title: "Password",
    italic: "Lab",
    icon: KeyRound,
    body: "Find out whether a password has appeared in a known data breach, without revealing it to anyone. It's hashed on your device, and only the first five characters of the hash are sent.",
    visual: <HashVisual />,
  },
  {
    n: "02",
    href: "/lab/link",
    title: "Link",
    italic: "Inspector",
    icon: Link2,
    body: "Take a URL apart before you click it. Spot look-alike domains, hidden redirects, punycode tricks and missing security headers, inspected from our server instead of your browser.",
    visual: <UrlVisual />,
  },
  {
    n: "03",
    href: "/lab/message",
    title: "Scam",
    italic: "Analyzer",
    icon: MessageSquareWarning,
    body: "Paste a suspicious email, text or DM. Claude reads it like a fraud analyst, quotes the exact lines that are red flags and tells you what to do next.",
    visual: <MessageVisual />,
  },
];

export function LabStack() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });

  return (
    <section id="lab" aria-labelledby="lab-title" className="scroll-mt-20">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <p className="eyebrow mb-6">§ 02 — The lab</p>
        <h2 id="lab-title" className="max-w-3xl text-[clamp(2.2rem,5vw,4rem)] font-medium leading-[1.02] tracking-[-0.035em]">
          Three instruments. <span className="font-display italic font-normal text-muted">One question:</span> can I trust this?
        </h2>
      </div>

      <div ref={ref} className="relative mx-auto mt-16 max-w-7xl px-5 md:px-8">
        {tools.map((tool, i) => (
          <StackCard key={tool.n} tool={tool} index={i} total={tools.length} progress={scrollYProgress} />
        ))}
      </div>
    </section>
  );
}

function StackCard({ tool, index, total, progress }: { tool: Tool; index: number; total: number; progress: MotionValue<number> }) {
  const reduce = useReducedMotion();
  // Each card shrinks slightly as the next one slides over it
  const start = index / total;
  const scale = useTransform(progress, [start, 1], [1, reduce ? 1 : 1 - (total - index - 1) * 0.045]);
  const Icon = tool.icon;

  return (
    <div className="sticky h-[min(78vh,640px)] pb-8" style={{ zIndex: index + 1, top: 96 + index * 22 }}>
      <motion.article
        style={{ scale }}
        className="crop relative grid h-full origin-top grid-rows-[auto_1fr] overflow-hidden rounded-[28px] border border-line-strong bg-bg-elev md:grid-cols-[1fr_1.1fr] md:grid-rows-1"
      >
        <div className="flex flex-col justify-between gap-6 p-7 md:p-12">
          <div>
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-muted">TOOL {tool.n} / 03</span>
              <Icon size={20} className="text-signal" aria-hidden />
            </div>
            <h3 className="mt-6 text-5xl font-medium tracking-[-0.04em] md:text-7xl">
              {tool.title} <span className="font-display font-normal italic">{tool.italic}</span>
            </h3>
            <p className="mt-5 max-w-md leading-relaxed text-muted">{tool.body}</p>
          </div>
          <Link
            href={tool.href}
            className="group inline-flex w-fit items-center gap-2 border-b border-signal pb-1 text-sm font-medium text-fg"
          >
            Open {tool.title} {tool.italic}
            <ArrowUpRight size={16} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </div>
        <div className="relative hidden border-l border-line bg-bg-sunk md:block">
          <div className="hairgrid absolute inset-0 opacity-70" aria-hidden />
          <div className="relative flex h-full items-center justify-center p-10">{tool.visual}</div>
        </div>
      </motion.article>
    </div>
  );
}

/* ---------- Static illustrations of what each tool does (real example data) ---------- */

function HashVisual() {
  // SHA-1("password"). A real, well-known example.
  const hash = "5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8";
  return (
    <figure className="w-full max-w-md font-mono text-sm" aria-label="Example: how a password is hashed and split">
      <p className="text-muted">input</p>
      <p className="mt-1 text-lg tracking-widest">••••••••</p>
      <p className="mt-6 text-muted">sha-1 · computed on your device</p>
      <p className="mt-1 break-all text-[0.95rem] leading-relaxed">
        <span className="rounded bg-signal px-1 text-signal-ink">{hash.slice(0, 5)}</span>
        <span className="text-muted">{hash.slice(5)}</span>
      </p>
      <div className="mt-6 grid grid-cols-2 gap-3 text-xs">
        <div className="rounded-lg border border-signal/50 p-3">
          <p className="text-signal">→ sent</p>
          <p className="mt-1 text-muted">5 characters of the hash</p>
        </div>
        <div className="rounded-lg border border-line-strong p-3">
          <p>⌂ stays here</p>
          <p className="mt-1 text-muted">the other 35 characters, and the password itself</p>
        </div>
      </div>
    </figure>
  );
}

function UrlVisual() {
  const parts = [
    { t: "http://", label: "no TLS", bad: true },
    { t: "paypa1-secure.", label: "brand look-alike", bad: true },
    { t: "account-verify", label: "", bad: false },
    { t: ".zip", label: "often-abused TLD", bad: true },
    { t: "/signin", label: "", bad: false },
  ];
  return (
    <figure className="w-full max-w-md font-mono text-sm" aria-label="Example: a suspicious URL broken into parts">
      <p className="text-muted">anatomy of a lure</p>
      <div className="mt-4 flex flex-wrap items-start gap-y-6 text-base">
        {parts.map((p) => (
          <span key={p.t} className="relative">
            <span className={p.bad ? "text-danger underline decoration-dotted underline-offset-4" : ""}>{p.t}</span>
            {p.label && (
              <span className="absolute left-0 top-full mt-1 whitespace-nowrap text-[0.65rem] uppercase tracking-wider text-muted">
                ↳ {p.label}
              </span>
            )}
          </span>
        ))}
      </div>
      <div className="mt-12 flex items-center gap-3 rounded-lg border border-danger/40 p-3 text-xs">
        <span className="h-2 w-2 rounded-full bg-danger" />
        <span>3 red flags found before you visit the page</span>
      </div>
    </figure>
  );
}

function MessageVisual() {
  return (
    <figure className="w-full max-w-md text-sm" aria-label="Example: a scam text message with red flags highlighted">
      <div className="rounded-2xl rounded-bl-sm border border-line-strong bg-bg-elev p-4 leading-relaxed">
        Your parcel is on hold.{" "}
        <mark className="rounded bg-danger/20 px-0.5 text-fg">Pay the $1.99 redelivery fee within 2 hours</mark> or it will
        be returned: <mark className="rounded bg-danger/20 px-0.5 text-fg">bit.ly/3xP…</mark>
      </div>
      <ul className="mt-5 space-y-2 font-mono text-xs">
        <li className="flex gap-2"><span className="text-danger">●</span> artificial deadline</li>
        <li className="flex gap-2"><span className="text-danger">●</span> small payment request: a card-harvesting pattern</li>
        <li className="flex gap-2"><span className="text-danger">●</span> shortened link hides the destination</li>
      </ul>
    </figure>
  );
}
