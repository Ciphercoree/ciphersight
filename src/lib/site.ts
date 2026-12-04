export const site = {
  name: "CipherSight",
  tagline: "Trust, verified.",
  description:
    "CipherSight is an AI-assisted digital trust lab. Check passwords against known breaches without revealing them, inspect suspicious links safely, and get a clear explanation of whether a message is a scam.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  repo: "https://github.com/Ciphercoree",
} as const;

export const navLinks = [
  { href: "/lab/password", label: "Password Lab" },
  { href: "/lab/link", label: "Link Inspector" },
  { href: "/lab/message", label: "Scam Analyzer" },
  { href: "/privacy", label: "Privacy" },
] as const;
