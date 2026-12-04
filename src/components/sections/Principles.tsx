import { Reveal } from "@/components/motion/Reveal";

const principles = [
  {
    k: "A",
    title: "Nothing is stored",
    body: "No accounts, no databases, no logs of what you check. Requests are processed in memory and then forgotten.",
  },
  {
    k: "B",
    title: "Privacy by math",
    body: "Your password never leaves your device. Only a five-character hash prefix is sent, which matches hundreds of unrelated passwords.",
  },
  {
    k: "C",
    title: "Every verdict explained",
    body: "There are no bare scores. Each finding links to the exact evidence, quotes the line or URL part involved and explains why it matters.",
  },
  {
    k: "D",
    title: "Honest about limits",
    body: "These are informed signals, not guarantees. A clean result is not a promise of safety, and the tools say so clearly.",
  },
];

export function Principles() {
  return (
    <section aria-labelledby="principles-title" className="mx-auto max-w-7xl px-5 pt-40 md:px-8">
      <div className="grid gap-12 md:grid-cols-[0.9fr_1.1fr]">
        <Reveal>
          <p className="eyebrow mb-6">§ 03 — Principles</p>
          <h2 id="principles-title" className="text-[clamp(2.2rem,4.6vw,3.8rem)] font-medium leading-[1.02] tracking-[-0.035em]">
            A security tool <br />
            <span className="font-display font-normal italic text-signal">should earn</span> your trust too.
          </h2>
        </Reveal>

        <ol className="grid gap-px overflow-hidden rounded-3xl border border-line bg-line sm:grid-cols-2">
          {principles.map((p, i) => (
            <Reveal as="li" key={p.k} delay={i * 0.08} className="group bg-bg p-7 transition-colors hover:bg-bg-elev md:p-9">
              <span className="font-mono text-xs text-muted transition-colors group-hover:text-signal">{p.k}.</span>
              <h3 className="mt-6 text-xl font-medium tracking-tight">{p.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted">{p.body}</p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
