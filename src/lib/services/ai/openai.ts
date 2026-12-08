import { PlanSchema } from "@/lib/vastu/plan-schema";
import type { LLMClient, LLMWriteResult, VisionClient, VisionReadResult } from "./types";
import { LLM_SYSTEM_PROMPT, VISION_SYSTEM_PROMPT, llmUserPrompt, visionUserPrompt } from "./prompts";
import { extractJson } from "./json";

const API_URL = "https://api.openai.com/v1/chat/completions";
const VISION_MODEL = process.env.OPENAI_VISION_MODEL || "gpt-4o-mini";
const LLM_MODEL = process.env.OPENAI_LLM_MODEL || "gpt-4o-mini";

function apiKey(): string | undefined {
  return process.env.OPENAI_API_KEY || undefined;
}

async function chat(messages: unknown[], model: string): Promise<{ text: string; tokensIn: number; tokensOut: number }> {
  const res = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey()}` },
    body: JSON.stringify({ model, messages, temperature: 0 }),
  });
  if (!res.ok) throw new Error(`OpenAI API error ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return {
    text: data.choices?.[0]?.message?.content ?? "",
    tokensIn: data.usage?.prompt_tokens ?? 0,
    tokensOut: data.usage?.completion_tokens ?? 0,
  };
}

export const openAiVisionClient: VisionClient = {
  async readPlan({ buffer, mimeType }): Promise<VisionReadResult> {
    if (!apiKey()) return { available: false, reason: "OPENAI_API_KEY not set" };

    const dataUrl = `data:${mimeType};base64,${buffer.toString("base64")}`;
    const messages = [
      { role: "system", content: VISION_SYSTEM_PROMPT },
      {
        role: "user",
        content: [
          { type: "text", text: visionUserPrompt({ w: 0, h: 0 }) },
          { type: "image_url", image_url: { url: dataUrl } },
        ],
      },
    ];

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const { text, tokensIn, tokensOut } = await chat(messages, VISION_MODEL);
        const plan = PlanSchema.parse(extractJson(text));
        return { available: true, plan, tokensIn, tokensOut };
      } catch (err) {
        if (attempt === 1) return { available: false, reason: `Vision read failed: ${(err as Error).message}` };
      }
    }
    return { available: false, reason: "Vision read failed" };
  },
};

export const openAiLlmClient: LLMClient = {
  async writeSummary(input): Promise<LLMWriteResult> {
    if (!apiKey()) return { available: false };
    try {
      const messages = [
        { role: "system", content: LLM_SYSTEM_PROMPT },
        { role: "user", content: llmUserPrompt(input) },
      ];
      const { text, tokensIn, tokensOut } = await chat(messages, LLM_MODEL);
      return { available: true, summary: text.trim(), tokensIn, tokensOut };
    } catch {
      return { available: false };
    }
  },
};
