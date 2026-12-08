import { PlanSchema } from "@/lib/vastu/plan-schema";
import type { LLMClient, LLMWriteResult, VisionClient, VisionReadResult } from "./types";
import { LLM_SYSTEM_PROMPT, VISION_SYSTEM_PROMPT, llmUserPrompt, visionUserPrompt } from "./prompts";
import { extractJson } from "./json";

const VISION_MODEL = process.env.GEMINI_VISION_MODEL || "gemini-flash-latest";
const LLM_MODEL = process.env.GEMINI_LLM_MODEL || "gemini-flash-latest";

function apiKey(): string | undefined {
  return process.env.GEMINI_API_KEY || undefined;
}

function endpoint(model: string): string {
  return `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey()}`;
}

async function generate(parts: unknown[], systemPrompt: string, model: string): Promise<{ text: string; tokensIn: number; tokensOut: number }> {
  const res = await fetch(endpoint(model), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: "user", parts }],
      generationConfig: { temperature: 0 },
    }),
  });
  if (!res.ok) throw new Error(`Gemini API error ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return {
    text: data.candidates?.[0]?.content?.parts?.[0]?.text ?? "",
    tokensIn: data.usageMetadata?.promptTokenCount ?? 0,
    tokensOut: data.usageMetadata?.candidatesTokenCount ?? 0,
  };
}

export const geminiVisionClient: VisionClient = {
  async readPlan({ buffer, mimeType }): Promise<VisionReadResult> {
    if (!apiKey()) return { available: false, reason: "GEMINI_API_KEY not set" };

    const parts = [
      { text: visionUserPrompt({ w: 0, h: 0 }) },
      { inline_data: { mime_type: mimeType, data: buffer.toString("base64") } },
    ];

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const { text, tokensIn, tokensOut } = await generate(parts, VISION_SYSTEM_PROMPT, VISION_MODEL);
        const plan = PlanSchema.parse(extractJson(text));
        return { available: true, plan, tokensIn, tokensOut };
      } catch (err) {
        if (attempt === 1) return { available: false, reason: `Vision read failed: ${(err as Error).message}` };
      }
    }
    return { available: false, reason: "Vision read failed" };
  },
};

export const geminiLlmClient: LLMClient = {
  async writeSummary(input): Promise<LLMWriteResult> {
    if (!apiKey()) return { available: false };
    try {
      const { text, tokensIn, tokensOut } = await generate([{ text: llmUserPrompt(input) }], LLM_SYSTEM_PROMPT, LLM_MODEL);
      return { available: true, summary: text.trim(), tokensIn, tokensOut };
    } catch {
      return { available: false };
    }
  },
};
