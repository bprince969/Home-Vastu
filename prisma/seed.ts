import { PrismaClient } from "@prisma/client";
import { PLACEHOLDER_RULES, BUSINESS_RULES, PLOT_RULES, type PlaceholderRule } from "../src/lib/vastu/placeholder-rules";

const prisma = new PrismaClient();

const RULE_SETS: { ruleSet: "home" | "business" | "plot"; rules: PlaceholderRule[] }[] = [
  { ruleSet: "home", rules: PLACEHOLDER_RULES },
  { ruleSet: "business", rules: BUSINESS_RULES },
  { ruleSet: "plot", rules: PLOT_RULES },
];

async function main() {
  const existing = await prisma.rule.count();
  if (existing > 0) {
    console.log(`Rule table already has ${existing} rows — skipping seed.`);
    return;
  }

  let total = 0;
  for (const { ruleSet, rules } of RULE_SETS) {
    for (const rule of rules) {
      await prisma.rule.create({
        data: {
          ruleSet,
          element: rule.element,
          severity: rule.severity,
          points: rule.points,
          roomWeight: rule.roomWeight,
          condition: rule.condition ? JSON.stringify(rule.condition) : null,
          explanationEn: rule.explanationEn,
          explanationHi: rule.explanationHi,
          fixes: JSON.stringify(rule.fixes),
          status: "draft",
          isPlaceholder: true,
        },
      });
      total++;
    }
  }

  console.log(`Seeded ${total} placeholder rules across ${RULE_SETS.length} rule sets.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
