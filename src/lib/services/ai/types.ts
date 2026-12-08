import type { Plan } from "@/lib/vastu/plan-schema";

export type VisionReadResult = {
  available: true;
  plan: Plan;
  tokensIn: number;
  tokensOut: number;
} | {
  available: false;
  reason: string;
};

export type VisionClient = {
  /** Reads a floor plan image/PDF-page and returns a zod-validated Plan (§7.1). Never guesses — unseen rooms are `unknown`. */
  readPlan(image: { buffer: Buffer; mimeType: string }): Promise<VisionReadResult>;
};

export type LLMWriteInput = {
  language: "en" | "hi";
  score: number;
  afterFixesScore: number;
  issues: { element: string; severityLabel: string; explanation: string }[];
};

export type LLMWriteResult = { available: true; summary: string; tokensIn: number; tokensOut: number } | { available: false };

export type LLMClient = {
  /** Writes the short "what this means for you" summary. Must not invent issues, fixes or promises — see the system prompt in each adapter. */
  writeSummary(input: LLMWriteInput): Promise<LLMWriteResult>;
};
