import { connection } from "next/server";
import { z } from "zod";
import { aiConfigured, AiUnavailableError, analyzeWithClaude } from "@/lib/ai/analyze-message";
import { analyzeMessageHeuristically } from "@/lib/scam-heuristics";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import type { MessageReport } from "@/lib/message-report";

const Body = z.object({
  text: z
    .string()
    .trim()
    .min(12, "Paste a little more of the message so there's something to analyze.")
    .max(8000, "That's too long. Paste up to 8,000 characters."),
});

/** Lets the UI show which engine is active before the first analysis. */
export async function GET() {
  // Read the environment per request, not at build time, so adding a key later takes effect
  await connection();
  return Response.json({ ai: aiConfigured() }, { headers: { "cache-control": "no-store" } });
}

export async function POST(req: Request) {
  const limited = rateLimit(`msg:${clientIp(req)}`, 8, 60_000);
  if (!limited.ok) {
    return Response.json(
      { error: `Too many analyses. Try again in ${limited.retryAfter}s.` },
      { status: 429, headers: { "retry-after": String(limited.retryAfter) } },
    );
  }

  let text: string;
  try {
    ({ text } = Body.parse(await req.json()));
  } catch (e) {
    const msg = e instanceof z.ZodError ? e.issues[0]?.message : "Invalid request.";
    return Response.json({ error: msg }, { status: 400 });
  }

  let report: MessageReport;
  if (aiConfigured()) {
    try {
      report = await analyzeWithClaude(text);
    } catch (e) {
      report = analyzeMessageHeuristically(text);
      report.note = `${e instanceof AiUnavailableError ? e.message : "The AI engine failed."} Showing the rule-based analysis instead.`;
    }
  } else {
    report = analyzeMessageHeuristically(text);
  }

  return Response.json(report, { headers: { "cache-control": "no-store" } });
}
