import sharp from "sharp";
import { visionClient, aiProvider } from "@/lib/services/ai";
import { prisma } from "@/lib/prisma";
import type { Plan } from "./plan-schema";

export type AnalyzeResult = {
  plan: Plan;
  overallConfidence: number;
  aiAvailable: boolean;
  suggestGridEditor: boolean;
};

const LOW_CONFIDENCE_THRESHOLD = 0.5;

function emptyPlan(w: number, h: number): Plan {
  return {
    imageSize: { w, h },
    outline: [
      { x: 0, y: 0 },
      { x: w, y: 0 },
      { x: w, y: h },
      { x: 0, y: h },
    ],
    rooms: [],
    doors: [],
    fixtures: [],
  };
}

/**
 * Always returns a usable Plan, even with no AI configured or a failed
 * read — in that case rooms/doors are empty and `suggestGridEditor` is
 * true, which the confirm step uses to steer the buyer to "Draw it
 * yourself" per §5.6 Step 1.
 */
export async function analyzePlanImage(
  buffer: Buffer,
  mimeType: string,
  ids: { draftId?: string }
): Promise<AnalyzeResult> {
  const { width = 0, height = 0 } = await sharp(buffer).metadata();

  const result = await visionClient.readPlan({ buffer, mimeType });

  if (!result.available) {
    return { plan: emptyPlan(width, height), overallConfidence: 0, aiAvailable: false, suggestGridEditor: true };
  }

  if (aiProvider) {
    await prisma.aiUsage.create({
      data: {
        draftId: ids.draftId,
        provider: aiProvider,
        purpose: "vision",
        inputTokens: result.tokensIn,
        outputTokens: result.tokensOut,
      },
    });
  }

  const confidences = result.plan.rooms.map((r) => r.confidence);
  const overallConfidence = confidences.length > 0 ? confidences.reduce((a, b) => a + b, 0) / confidences.length : 0;

  return {
    plan: result.plan,
    overallConfidence,
    aiAvailable: true,
    suggestGridEditor: overallConfidence < LOW_CONFIDENCE_THRESHOLD || result.plan.rooms.length === 0,
  };
}
