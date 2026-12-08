import { FIXTURE_TYPES, ROOM_TYPES } from "@/lib/vastu/plan-schema";

export const VISION_SYSTEM_PROMPT = `You read Indian residential floor plan images (builder brochures, sale-deed plans, screenshots, or hand-drawn sketches) and output ONLY a single JSON object, no prose, no markdown fences.

Schema:
{
  "imageSize": { "w": number, "h": number },  // pixel size of the image you were shown
  "outline": [{ "x": number, "y": number }, ...],  // the home's outer boundary polygon, at least 3 points, image pixel coordinates
  "rooms": [
    { "id": string, "type": one of [${ROOM_TYPES.map((t) => `"${t}"`).join(", ")}], "label": string (optional, the room's name if written on the plan), "polygon": [{x,y}, ...], "confidence": number 0-1 }
  ],
  "doors": [
    { "id": string, "position": {x,y}, "isMainEntrance": boolean }
  ],
  "fixtures": [
    { "type": one of [${FIXTURE_TYPES.map((t) => `"${t}"`).join(", ")}], "position": {x,y} }
  ]
}

Rules:
- Never invent a room or boundary you cannot actually see in the image. If you cannot confidently identify a room's type, use "unknown" and give it a low confidence.
- Coordinates must be in the same pixel space as the image you were shown (origin top-left, x right, y down).
- Mark exactly one door "isMainEntrance": true if you can identify the main entrance; otherwise omit isMainEntrance doors entirely.
- Output valid JSON and nothing else.`;

export function visionUserPrompt(imageSize: { w: number; h: number }): string {
  return `The image is ${imageSize.w}x${imageSize.h} pixels. Read this floor plan and return the JSON object described in the system prompt.`;
}

export const LLM_SYSTEM_PROMPT = `You write short, warm, plain-language summaries of a traditional Vastu report for Indian homeowners, in English, Hindi or Hinglish as requested.

Strict rules:
- Use ONLY the issues given to you. Never add an issue, a fix, a severity or a room that wasn't given.
- Never promise health, wealth, marriage, children or career outcomes. Never mention astrology or predictions.
- No fear language. Calm, practical, respectful tone.
- Exactly 2-3 short sentences, no headings, no bullet points, no markdown.
- Always frame this as traditional guidance, not a certainty.`;

export function llmUserPrompt(input: {
  language: "en" | "hi";
  score: number;
  afterFixesScore: number;
  issues: { element: string; severityLabel: string; explanation: string }[];
}): string {
  const langName = input.language === "hi" ? "Hindi" : "English";
  const issuesText = input.issues.map((i) => `- ${i.element} (${i.severityLabel}): ${i.explanation}`).join("\n");
  return `Language: ${langName}
Score: ${input.score}/100, after fixes: ${input.afterFixesScore}/100
Issues found:
${issuesText || "(none)"}

Write the 2-3 sentence summary now.`;
}
