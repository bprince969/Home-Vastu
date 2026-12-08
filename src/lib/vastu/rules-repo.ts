import { prisma } from "@/lib/prisma";
import { RuleConditionSchema } from "./condition-schema";
import type { Fix } from "./types";
import type { RuleRow } from "./engine";
import type { Mode } from "@prisma/client";

/** Loads every rule for a ruleSet and parses its stored JSON into engine-ready shape. */
export async function loadRuleRows(ruleSet: Mode): Promise<RuleRow[]> {
  const rows = await prisma.rule.findMany({ where: { ruleSet } });
  return rows.map((r) => ({
    id: r.id,
    element: r.element,
    severity: r.severity as RuleRow["severity"],
    points: r.points,
    roomWeight: r.roomWeight,
    condition: r.condition ? RuleConditionSchema.parse(JSON.parse(r.condition)) : null,
    explanationEn: r.explanationEn,
    explanationHi: r.explanationHi,
    fixes: JSON.parse(r.fixes) as Fix[],
  }));
}
