import type { LLMClient, VisionClient } from "./types";
import { openAiVisionClient, openAiLlmClient } from "./openai";
import { geminiVisionClient, geminiLlmClient } from "./gemini";

const unavailableVision: VisionClient = {
  async readPlan() {
    return { available: false, reason: "No AI provider configured" };
  },
};

const unavailableLlm: LLMClient = {
  async writeSummary() {
    return { available: false };
  },
};

/** Picks the adapter by env so the rest of the app never imports a provider SDK directly. */
function pickProvider(): "openai" | "gemini" | null {
  const configured = (process.env.AI_PROVIDER || "").toLowerCase();
  if (configured === "openai" && process.env.OPENAI_API_KEY) return "openai";
  if (configured === "gemini" && process.env.GEMINI_API_KEY) return "gemini";
  // No explicit choice (or the chosen one has no key) — fall back to whichever key exists.
  if (process.env.OPENAI_API_KEY) return "openai";
  if (process.env.GEMINI_API_KEY) return "gemini";
  return null;
}

const provider = pickProvider();

export const visionClient: VisionClient = provider === "openai" ? openAiVisionClient : provider === "gemini" ? geminiVisionClient : unavailableVision;

export const llmClient: LLMClient = provider === "openai" ? openAiLlmClient : provider === "gemini" ? geminiLlmClient : unavailableLlm;

export const aiProvider = provider;
