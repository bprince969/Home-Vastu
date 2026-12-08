import { z } from "zod";
import { ZONES_8 } from "./geometry";
import { ROOM_TYPES } from "./plan-schema";

const ZoneSchema = z.enum(ZONES_8 as unknown as [string, ...string[]]);

/** Fires when a room of `roomType` has at least `minOverlap` of its area in any of `zonesAny`. */
const RoomConditionSchema = z.object({
  kind: z.literal("room"),
  roomType: z.enum(ROOM_TYPES),
  zonesAny: z.array(ZoneSchema).min(1),
  minOverlap: z.number().min(0).max(1).default(0.4),
});

/** Fires when the main door (or a fixture of `fixtureType`) falls in any of `zonesAny`. */
const PointConditionSchema = z.object({
  kind: z.literal("point"),
  source: z.enum(["main_door", "fixture"]),
  fixtureType: z.string().optional(),
  zonesAny: z.array(ZoneSchema).min(1),
});

/** Fires when NO room of `roomType` overlaps `zone` by at least `minOverlap` — the inverse of RoomConditionSchema. */
const RoomAbsentConditionSchema = z.object({
  kind: z.literal("room_absent"),
  roomType: z.enum(ROOM_TYPES),
  zone: ZoneSchema,
  minOverlap: z.number().min(0).max(1).default(0.4),
});

/** Fires when fixtures of `fixtureTypeA` and `fixtureTypeB` both exist and the nearest pair is within `maxDistanceRatio` of the outline's bounding-box diagonal. */
const FixtureProximityConditionSchema = z.object({
  kind: z.literal("fixture_proximity"),
  fixtureTypeA: z.string(),
  fixtureTypeB: z.string(),
  maxDistanceRatio: z.number().min(0).max(1).default(0.15),
});

/** Fires when a room of any type in `roomTypesAny` overlaps the home's centre (Brahmasthan) by at least `minOverlap`. */
const CentreConditionSchema = z.object({
  kind: z.literal("centre"),
  roomTypesAny: z.array(z.enum(ROOM_TYPES)).min(1),
  minOverlap: z.number().min(0).max(1).default(0.2),
});

/** Fires when geometry.findCornerIssues reports `issueKind` at `corner`. */
const CornerConditionSchema = z.object({
  kind: z.literal("corner"),
  corner: z.enum(["NE", "NW", "SE", "SW"]),
  issueKind: z.enum(["missing", "extended"]),
});

/** §4 plot mode — fires when the plot's ground slope (down-hill direction) is toward any of `zonesAny`. No-op outside plot mode (no slope reading is ever taken). */
const SlopeConditionSchema = z.object({
  kind: z.literal("slope"),
  zonesAny: z.array(ZoneSchema).min(1),
});

export const RuleConditionSchema = z.discriminatedUnion("kind", [
  RoomConditionSchema,
  PointConditionSchema,
  RoomAbsentConditionSchema,
  FixtureProximityConditionSchema,
  CentreConditionSchema,
  CornerConditionSchema,
  SlopeConditionSchema,
]);

export type RuleCondition = z.infer<typeof RuleConditionSchema>;
