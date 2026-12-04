# CipherSight: Trust, verified.

An AI-assisted **digital trust lab**: three working tools that help people decide whether to trust a password, a link or a message, with every verdict explained.

| Tool | What it does | How it stays private |
|---|---|---|
| **Password Lab** | Pattern-aware strength estimate (common passwords, leetspeak, keyboard walks, sequences, years), a real breach check, and a CSPRNG passphrase generator | SHA-1 is computed in the browser; only a 5-char prefix is sent to [Pwned Passwords](https://haveibeenpwned.com/API/v3#PwnedPasswords) (k-anonymity, with padding) |
| **Link Inspector** | URL anatomy, look-alike/brand impersonation, punycode homographs, `@` decoys, shorteners, abused TLDs, plus a server-side live probe: redirect chain, TLS certificate (trust, age, expiry), security headers | The user's browser never opens the link. The probe refuses private/reserved IPs at the socket level (SSRF-safe, no DNS-rebinding gap) and downloads headers only |
| **Scam Analyzer** | Paste an email/SMS/DM and get a verdict, scam type, confidence, red flags quoting the exact lines, and next steps | Claude (structured outputs) when `ANTHROPIC_API_KEY` is set, otherwise a rule-based engine. Nothing is stored |

## Stack

- **Next.js 16** (App Router, Cache Components, Turbopack) · **React 19** · **TypeScript** (strict)
- **Tailwind CSS 4** with custom design tokens (light + dark themes)
- **Motion** for animation · **Lenis** for smooth scroll · **Lucide** icons
- **Anthropic SDK** (`claude-opus-5-5`, structured outputs, server-side refusal fallback)
- **Zod** for request and AI-output validation · **Vitest** for unit tests

## Design

The concept is a **forensic dossier**: warm ink and bone paper, one amber "signal" color, and Instrument Serif italics against Geist. The signature motif is **redaction**: phrases are "declassified" as you scroll.

The hero is a Canvas 2D *signal field*. Needles align to your cursor like iron filings, and red threat particles that cross the lens get caught.

Motion respects `prefers-reduced-motion` everywhere: canvas draws one static frame, smooth scrolling and reveals turn off.

## Getting started

```bash
npm install
cp .env.example .env.local   # optional: add ANTHROPIC_API_KEY
npm run dev                  # http://localhost:3000
```

| Script | |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production build / serve |
| `npm test` | Unit tests (SSRF guard, URL analysis, password analysis, scam heuristics) |
| `npm run typecheck` | TypeScript |
| `npm run lint` | ESLint |

### Environment variables

| Name | Required | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | for production | Canonical URLs, sitemap, Open Graph |
| `ANTHROPIC_API_KEY` | optional | Enables the Claude engine in the Scam Analyzer. Server-only |

## Project structure

```
src/
  app/
    page.tsx                  landing page
    lab/{password,link,message}/page.tsx
    api/inspect-link/route.ts    URL analysis + live probe
    api/analyze-message/route.ts Claude / heuristic analysis
    privacy/, not-found, sitemap, robots, opengraph-image
  components/
    sections/   landing sections (Hero, LabStack, Manifesto…)
    lab/        tool UIs
    motion/     SplitText, Reveal, Redacted, Reticle
    ui/         Gauge, Toast, MagneticButton, ThemeToggle, Logo
  lib/
    password.ts, passphrase.ts   client-side analysis
    url-analysis.ts              lexical URL heuristics
    net/ip.ts, net/probe.ts      SSRF-safe probing
    scam-heuristics.ts, ai/      message analysis engines
```

## Security notes

- Strict security headers (CSP, HSTS, `frame-ancestors 'none'`, Permissions-Policy, etc.) in `next.config.ts`.
- All API input is validated with Zod; per-IP rate limits on both API routes (in-memory: swap for Redis/KV when running multiple instances).
- The AI prompt treats the pasted message as untrusted data (prompt-injection attempts are themselves a red flag), and quotes returned by the model are verified against the original text.
- Results are informed signals, not guarantees. The UI says so.

---

Project 1 of the 10-website journey · built by [Ciphercore](https://github.com/Ciphercoree)
