import type { Metadata } from "next";
import { Reveal } from "@/components/motion/Reveal";

export const metadata: Metadata = {
  title: "Privacy: what happens to what you check",
  description: "Exactly what data each CipherSight tool processes, where it goes, and what is never stored.",
  alternates: { canonical: "/privacy" },
};

const sections = [
  {
    tool: "Password Lab",
    stays: "Your password, and 35 of the 40 characters of its SHA-1 hash.",
    leaves: "The first 5 hash characters go to Have I Been Pwned's Pwned Passwords API when you press “Check known breaches”. Padding is requested, so even the response size reveals nothing.",
    stored: "Nothing. Strength analysis and the passphrase generator run entirely in your browser.",
  },
  {
    tool: "Link Inspector",
    stays: "Your browser never contacts the link.",
    leaves: "The URL is sent to our server. With Live probe on, our server requests the page's response headers (not its content) from the site and follows up to 5 redirects. It refuses private and internal network addresses.",
    stored: "Nothing. Reports are generated in memory and returned to you.",
  },
  {
    tool: "Scam Analyzer",
    stays: "Nothing on your device is accessed beyond the text you paste.",
    leaves: "The text is sent to our server. If the Claude engine is enabled, it's forwarded to Anthropic's API for analysis under Anthropic's commercial data terms. Otherwise it's checked by local rules on our server.",
    stored: "CipherSight stores nothing. Remove names, account numbers and other personal details before pasting.",
  },
];

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-5xl px-5 pt-32 md:px-8 md:pt-40">
      <p className="eyebrow">Privacy</p>
      <h1 className="mt-5 text-[clamp(2.6rem,6vw,5rem)] font-medium leading-[0.98] tracking-[-0.04em]">
        What happens to <span className="font-display font-normal italic text-signal">what you check.</span>
      </h1>
      <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">
        CipherSight has no accounts, no analytics trackers, no cookies and no database. Here&apos;s
        exactly what each tool processes, in plain language.
      </p>

      <div className="mt-16 space-y-6">
        {sections.map((s, i) => (
          <Reveal key={s.tool} delay={i * 0.05} as="section" className="crop rounded-3xl border border-line-strong bg-bg-elev p-6 md:p-10">
            <h2 className="text-2xl font-medium tracking-tight">{s.tool}</h2>
            <dl className="mt-6 grid gap-6 md:grid-cols-3">
              <div>
                <dt className="eyebrow text-safe">Stays with you</dt>
                <dd className="mt-2 text-sm leading-relaxed text-muted">{s.stays}</dd>
              </div>
              <div>
                <dt className="eyebrow text-warn">Leaves your device</dt>
                <dd className="mt-2 text-sm leading-relaxed text-muted">{s.leaves}</dd>
              </div>
              <div>
                <dt className="eyebrow">Stored</dt>
                <dd className="mt-2 text-sm leading-relaxed text-muted">{s.stored}</dd>
              </div>
            </dl>
          </Reveal>
        ))}
      </div>

      <p className="mt-12 text-sm text-muted">
        Your theme preference (light or dark) is saved in your browser&apos;s local storage. It&apos;s
        the only thing CipherSight remembers, and it never leaves your device.
      </p>
    </div>
  );
}
