import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { navLinks, site } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="relative mt-32 border-t border-line">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 md:grid-cols-[1.4fr_1fr_1fr] md:px-8">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-5 text-sm leading-relaxed text-muted">
            A free lab for checking passwords, links and messages before you trust them. The tools
            store nothing, and the code is open source.
          </p>
        </div>

        <nav aria-label="Footer">
          <p className="eyebrow mb-4">The lab</p>
          <ul className="space-y-2.5 text-sm">
            {navLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-muted transition-colors hover:text-fg">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <p className="eyebrow mb-4">Built in the open</p>
          <a
            href={site.repo}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-muted transition-colors hover:text-fg"
          >
            Source on GitHub ↗
          </a>
          <p className="mt-6 text-xs leading-relaxed text-muted">
            The results are informed signals, not guarantees. When in doubt, contact the company or
            person directly through a channel you already trust.
          </p>
        </div>
      </div>

      {/* Oversized wordmark that bleeds off the bottom edge */}
      <div aria-hidden className="pointer-events-none select-none overflow-hidden">
        <p className="translate-y-[22%] text-center font-display text-[22vw] leading-none italic text-fg/[0.06]">
          CipherSight
        </p>
      </div>
    </footer>
  );
}
