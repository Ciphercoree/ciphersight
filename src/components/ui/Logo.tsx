import Link from "next/link";
import { site } from "@/lib/site";

/** Wordmark: an aperture glyph (an eye inside a lens) and the name. */
export function Logo() {
  return (
    <Link href="/" className="group flex items-center gap-2.5" aria-label={`${site.name} home`}>
      <svg
        viewBox="0 0 32 32"
        className="h-7 w-7 text-fg transition-transform duration-700 ease-out-expo group-hover:rotate-90"
        aria-hidden="true"
      >
        <circle cx="16" cy="16" r="14.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M5 16c3.2-5 7-7.5 11-7.5S23.8 11 27 16c-3.2 5-7 7.5-11 7.5S8.2 21 5 16Z" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="16" cy="16" r="3.6" className="fill-signal" />
      </svg>
      <span className="text-[1.05rem] font-medium tracking-tight">
        Cipher<span className="font-display text-[1.25rem] italic">Sight</span>
      </span>
    </Link>
  );
}
