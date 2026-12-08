import { z } from "zod";

export const ROOM_TYPES = [
  "kitchen",
  "bedroom",
  "master_bedroom",
  "children_bedroom",
  "guest_bedroom",
  "toilet",
  "bathroom",
  "puja",
  "living",
  "store",
  "staircase",
  "balcony",
  "dining",
  "study",
  "garage",
  // §4 business mode — shop/office/clinic
  "cash_counter",
  "owner_seat",
  "stock_area",
  "reception",
  "cabin",
  "unknown",
] as const;
export type RoomType = (typeof ROOM_TYPES)[number];

export const FIXTURE_TYPES = [
  "stove",
  "sink",
  "staircase",
  "water_tank",
  "water_tank_underground",
  "water_tank_overhead",
  "borewell",
  "sump",
  "septic_tank",
] as const;
export type FixtureType = (typeof FIXTURE_TYPES)[number];

const PointSchema = z.object({ x: z.number(), y: z.number() });

const RoomSchema = z.object({
  id: z.string(),
  type: z.enum(ROOM_TYPES),
  label: z.string().optional(),
  polygon: z.array(PointSchema).min(3),
  confidence: z.number().min(0).max(1),
});

const DoorSchema = z.object({
  id: z.string(),
  position: PointSchema,
  isMainEntrance: z.boolean(),
});

const FixtureSchema = z.object({
  type: z.enum(FIXTURE_TYPES),
  position: PointSchema,
});

/** §7.1 — the output of Step 2 (AI reading or the grid editor), before and after buyer confirmation. */
export const PlanSchema = z.object({
  imageSize: z.object({ w: z.number(), h: z.number() }),
  outline: z.array(PointSchema).min(3),
  rooms: z.array(RoomSchema),
  doors: z.array(DoorSchema),
  fixtures: z.array(FixtureSchema).optional(),
  floors: z.number().optional(),
});

export type Plan = z.infer<typeof PlanSchema>;
export type PlanRoom = z.infer<typeof RoomSchema>;
export type PlanDoor = z.infer<typeof DoorSchema>;
export type PlanFixture = z.infer<typeof FixtureSchema>;

export const ROOM_TYPE_LABELS: Record<RoomType, { en: string; hi: string }> = {
  kitchen: { en: "Kitchen", hi: "रसोई" },
  bedroom: { en: "Bedroom", hi: "बेडरूम" },
  master_bedroom: { en: "Master bedroom", hi: "मास्टर बेडरूम" },
  children_bedroom: { en: "Children's bedroom", hi: "बच्चों का बेडरूम" },
  guest_bedroom: { en: "Guest bedroom", hi: "गेस्ट बेडरूम" },
  toilet: { en: "Toilet", hi: "शौचालय" },
  bathroom: { en: "Bathroom", hi: "बाथरूम" },
  puja: { en: "Puja room", hi: "पूजा कक्ष" },
  living: { en: "Living room", hi: "लिविंग रूम" },
  store: { en: "Store", hi: "स्टोर" },
  staircase: { en: "Staircase", hi: "सीढ़ी" },
  balcony: { en: "Balcony", hi: "बालकनी" },
  dining: { en: "Dining", hi: "डाइनिंग" },
  study: { en: "Study", hi: "अध्ययन कक्ष" },
  garage: { en: "Garage", hi: "गैरेज" },
  cash_counter: { en: "Cash counter", hi: "कैश काउंटर" },
  owner_seat: { en: "Owner's seat", hi: "मालिक की सीट" },
  stock_area: { en: "Stock/storage", hi: "स्टॉक/भंडारण" },
  reception: { en: "Reception", hi: "रिसेप्शन" },
  cabin: { en: "Cabin", hi: "केबिन" },
  unknown: { en: "Unlabelled room", hi: "अचिह्नित कमरा" },
};
