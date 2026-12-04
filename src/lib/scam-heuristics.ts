import { analyzeUrl, normalizeInput } from "@/lib/url-analysis";
import type { MessageReport, RedFlag } from "@/lib/message-report";

type Rule = {
  id: string;
  title: string;
  pattern: RegExp;
  explanation: string;
  severity: RedFlag["severity"];
  weight: number;
  scamType?: string;
};

const RULES: Rule[] = [
  { id: "urgency", title: "Artificial urgency", pattern: /\b(urgent(ly)?|immediately|right away|within \d+\s*(hours?|hrs?|minutes?|mins?|days?)|today only|act now|final (notice|warning|reminder)|last chance|asap|expires? (today|soon|in))\b/i, explanation: "A deadline is meant to rush you past careful thinking. Real organizations rarely give you hours to act.", severity: "medium", weight: 15 },
  { id: "threat", title: "Threat of losing access or legal trouble", pattern: /\b(suspend(ed)?|locked|deactivat\w*|terminat\w*|disabled|unusual (activity|sign[- ]?in)|unauthori[sz]ed (access|login)|legal action|arrest|warrant|penalt(y|ies)|fined?)\b/i, explanation: "Fear makes people comply. Account and legal threats are the most common opener in phishing.", severity: "medium", weight: 15 },
  { id: "credentials", title: "Asks for passwords, codes or personal details", pattern: /\b(password|passcode|verify (your )?(account|identity|details)|confirm (your )?(account|identity|details)|login details|one[- ]time (code|password|pin)|otp|verification code|security code|pin( number)?|ssn|social security|bank details|card (number|details)|cvv|date of birth)\b/i, explanation: "Legitimate companies never ask you to send passwords or one-time codes by message. Anyone who has them can take over the account.", severity: "high", weight: 30, scamType: "Credential phishing" },
  { id: "payment", title: "Unusual payment method", pattern: /\b(gift ?cards?|itunes card|google play card|steam card|bitcoin|btc|crypto(currency)?|usdt|ethereum|wire transfer|western union|moneygram|zelle|cash ?app|venmo)\b/i, explanation: "Gift cards, crypto and wire transfers can't be reversed or traced. That's exactly why scammers ask for them.", severity: "high", weight: 30, scamType: "Payment fraud" },
  { id: "too-good", title: "Too good to be true", pattern: /\b(you('ve| have)? won|winner|prize|lottery|inheritance|free (iphone|gift|money)|claim (your|the) (reward|prize|refund)|guaranteed (returns?|profit)|double your|risk[- ]free)\b/i, explanation: "Unexpected prizes, refunds and guaranteed returns are bait to get your details or an 'unlock fee'.", severity: "high", weight: 25, scamType: "Advance-fee / prize scam" },
  { id: "small-fee", title: "Small fee to release something", pattern: /\b((re)?delivery|customs|shipping|handling|processing|release) (fee|charge|payment)\b|\bpay (a |the )?\$?\d+(\.\d{2})?\b/i, explanation: "A tiny fee (like $1.99) is a classic way to harvest card details. The real target is your card, not the fee.", severity: "high", weight: 25, scamType: "Delivery scam" },
  { id: "secrecy", title: "Asks you to keep it secret", pattern: /\b(don'?t tell (anyone|anybody)|keep (this|it) (between us|confidential|private)|do not share this (message|with))\b/i, explanation: "Secrecy keeps you from asking someone who would spot the scam.", severity: "medium", weight: 15 },
  { id: "generic", title: "Generic greeting", pattern: /\b(dear (customer|user|client|member|account holder|sir\/madam|sir or madam|valued customer))\b/i, explanation: "Companies you have an account with usually use your name. A generic greeting suggests a mass-sent message.", severity: "low", weight: 6 },
  { id: "job", title: "Easy-money job offer", pattern: /\b(work from home|earn \$?\d[\d,]* (per|a|\/) ?(day|hour|week)|no experience (needed|required)|task[- ]based|like (videos|posts) and earn|part[- ]time (job|position) .* (whatsapp|telegram))\b/i, explanation: "Task and 'easy money' jobs often end with you paying a 'deposit' to unlock earnings you never receive.", severity: "high", weight: 32, scamType: "Job / task scam" },
  { id: "family", title: "\"New number\" family emergency", pattern: /\b(hi (mum|mom|dad)|hey (mum|mom|dad)|(this is my|it'?s my) new number|lost my phone|broke my phone)\b/i, explanation: "Impersonating a family member who 'lost their phone' is a fast-growing scam. Call them on their old number to check.", severity: "high", weight: 25, scamType: "Impersonation scam" },
  { id: "callback", title: "Pushes you to call a number", pattern: /\b(call (us|this number|our (support|fraud) team)( now| immediately| today)?|contact (our )?support at \+?\d)/i, explanation: "Callback scams move you to a phone line run by the scammer, where pressure works better.", severity: "medium", weight: 12, scamType: "Callback phishing" },
  { id: "attachment", title: "Pushes you to open an attachment", pattern: /\b(open the attach(ed|ment)|see attached (invoice|document|file)|download the (file|invoice|document))\b/i, explanation: "Unexpected attachments are a common way to deliver malware.", severity: "medium", weight: 12 },
];

const URL_RE = /\b((?:https?:\/\/|www\.)[^\s<>"']+|[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|net|org|xyz|top|info|io|co|ly|me|link|click|zip|mov|app|site|online|shop|live|support|us|uk|ng|my)(?:\/[^\s<>"']*)?)/gi;

/** The sentence or line around a match, so the quote reads naturally. */
function quoteAround(text: string, index: number, length: number): string {
  const start = Math.max(text.lastIndexOf("\n", index), text.lastIndexOf(". ", index) + 1, index - 120, 0);
  let end = text.length;
  for (const stop of ["\n", ". ", "! ", "? "]) {
    const i = text.indexOf(stop, index + length);
    if (i !== -1) end = Math.min(end, i + 1);
  }
  end = Math.min(end, index + length + 120);
  return text.slice(start, end).trim();
}

export function analyzeMessageHeuristically(text: string): MessageReport {
  const flags: RedFlag[] = [];
  const types = new Map<string, number>();
  let score = 0;

  for (const rule of RULES) {
    const m = rule.pattern.exec(text);
    if (!m) continue;
    flags.push({ title: rule.title, quote: quoteAround(text, m.index, m[0].length), explanation: rule.explanation, severity: rule.severity });
    score += rule.weight;
    if (rule.scamType) types.set(rule.scamType, (types.get(rule.scamType) ?? 0) + rule.weight);
  }

  // Inspect up to 5 links found in the message
  const urls = [...new Set(text.match(URL_RE) ?? [])].slice(0, 5);
  for (const raw of urls) {
    try {
      const lex = analyzeUrl(normalizeInput(raw));
      const worst = lex.signals.filter((s) => s.weight >= 10).sort((a, b) => b.weight - a.weight);
      if (worst.length) {
        flags.push({ title: `Suspicious link: ${lex.unicodeHost ?? lex.host}`, quote: raw, explanation: worst.slice(0, 2).map((s) => s.title).join("; ") + ". Open it in the Link Inspector for the full breakdown.", severity: worst[0].severity === "high" ? "high" : "medium" });
        score += Math.min(35, worst.reduce((s, x) => s + x.weight, 0));
      }
    } catch {
      /* not a parseable URL — ignore */
    }
  }

  const verdict: MessageReport["verdict"] = score >= 45 ? "likely_scam" : score >= 15 ? "suspicious" : "safe";
  const scamType = [...types.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? (verdict === "safe" ? null : "Possible phishing");
  // Rule-based confidence is deliberately capped. Patterns can't understand context
  const confidence = verdict === "safe" ? (flags.length ? 45 : 55) : Math.min(80, 40 + score / 2);

  const summary =
    verdict === "likely_scam"
      ? `This message shows ${flags.length} classic scam patterns${scamType ? `, consistent with ${scamType.toLowerCase()}` : ""}.`
      : verdict === "suspicious"
        ? "Some warning signs are present. Verify the sender through a channel you already trust before acting."
        : "No common scam patterns matched. Pattern matching can miss carefully written scams, so stay alert if anything feels off.";

  const actions =
    verdict === "safe"
      ? ["If the message asks you to do something unusual, confirm it through the company's official app or website."]
      : [
          "Don't click links, open attachments or reply to the message.",
          "Contact the company or person directly using a number or website you already know, not anything in this message.",
          ...(flags.some((f) => /password|code|details/i.test(f.title)) ? ["If you've already entered a password or code, change it now and enable two-factor authentication."] : []),
          ...(flags.some((f) => /payment|fee/i.test(f.title)) ? ["If you've already paid, contact your bank or card provider immediately."] : []),
          "Report it: forward phishing texts to 7726 (US/UK), and emails to your provider's phishing report address.",
        ];

  return { engine: "heuristic", verdict, confidence: Math.round(confidence), scamType, summary, redFlags: flags, actions };
}
