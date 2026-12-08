import type { Plan } from "@/lib/vastu/plan-schema";
import type { FiredRuleSnapshot } from "@/lib/vastu/types";

/** Static illustrative sample for the landing hero's 3D model — never a real buyer's plan. */
export const LANDING_SAMPLE_PLAN: Plan = {
  imageSize: { w: 250, h: 180 },
  outline: [
    { x: 10, y: 10 },
    { x: 240, y: 10 },
    { x: 240, y: 170 },
    { x: 10, y: 170 },
  ],
  rooms: [
    { id: "kitchen", type: "kitchen", polygon: [{ x: 10, y: 10 }, { x: 100, y: 10 }, { x: 100, y: 80 }, { x: 10, y: 80 }], confidence: 1 },
    { id: "living", type: "living", polygon: [{ x: 100, y: 10 }, { x: 240, y: 10 }, { x: 240, y: 80 }, { x: 100, y: 80 }], confidence: 1 },
    { id: "bedroom", type: "bedroom", polygon: [{ x: 10, y: 80 }, { x: 120, y: 80 }, { x: 120, y: 170 }, { x: 10, y: 170 }], confidence: 1 },
    { id: "toilet", type: "toilet", polygon: [{ x: 120, y: 80 }, { x: 170, y: 80 }, { x: 170, y: 125 }, { x: 120, y: 125 }], confidence: 1 },
    { id: "puja", type: "puja", polygon: [{ x: 170, y: 80 }, { x: 240, y: 80 }, { x: 240, y: 125 }, { x: 170, y: 125 }], confidence: 1 },
    { id: "store", type: "store", polygon: [{ x: 120, y: 125 }, { x: 240, y: 125 }, { x: 240, y: 170 }, { x: 120, y: 170 }], confidence: 1 },
  ],
  doors: [{ id: "door", position: { x: 125, y: 10 }, isMainEntrance: true }],
};

export const LANDING_SAMPLE_FIRED_RULES: FiredRuleSnapshot[] = [
  {
    ruleId: "sample-kitchen",
    element: "kitchen",
    severity: "major",
    points: 10,
    roomWeight: 1.5,
    explanationEn: "In the North-West instead of South-East.",
    explanationHi: "दक्षिण-पूर्व के बजाय उत्तर-पश्चिम में है।",
    fixes: [],
  },
  {
    ruleId: "sample-toilet",
    element: "toilet",
    severity: "moderate",
    points: 9,
    roomWeight: 1.1,
    explanationEn: "Close to the centre — keep it well lit.",
    explanationHi: "केंद्र के पास — इसे रोशन रखें।",
    fixes: [],
  },
  {
    ruleId: "sample-store",
    element: "store",
    severity: "moderate",
    points: 5,
    roomWeight: 1,
    explanationEn: "Heavy storage near the centre.",
    explanationHi: "केंद्र के पास भारी सामान।",
    fixes: [],
  },
];
