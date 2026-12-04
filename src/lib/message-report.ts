/** Shared shape returned by POST /api/analyze-message. */
export type RedFlag = {
  title: string;
  /** An exact excerpt from the message, or null if the flag isn't tied to one line. */
  quote: string | null;
  explanation: string;
  severity: "low" | "medium" | "high";
};

export type MessageReport = {
  engine: "claude" | "heuristic";
  verdict: "safe" | "suspicious" | "likely_scam";
  /** 0–100: how confident the engine is in its verdict. */
  confidence: number;
  scamType: string | null;
  summary: string;
  redFlags: RedFlag[];
  actions: string[];
  /** Shown when the AI engine was requested but the heuristic engine answered. */
  note?: string;
};
