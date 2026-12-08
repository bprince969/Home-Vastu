import { prisma } from "@/lib/prisma";
import { storage } from "@/lib/storage";
import { scoreLabel } from "@/lib/vastu/scoring";
import type { FiredRuleSnapshot } from "@/lib/vastu/types";
import { PLACEMENT_GUIDE, COLOUR_SCHEME } from "@/lib/vastu/guidance";
import { PlanSchema, ROOM_TYPE_LABELS, type RoomType, type Plan } from "@/lib/vastu/plan-schema";
import { computeCentre, roomZoneOverlaps, rotatePlanToNorth, type ZoneId8 } from "@/lib/vastu/geometry";
import { loadRuleRows } from "@/lib/vastu/rules-repo";
import type { RuleRow } from "@/lib/vastu/engine";
import { getEntitlements } from "@/lib/entitlements";
import type { Report, Order } from "@prisma/client";
import { ScoreDial } from "@/components/ScoreDial";
import { StatusChip } from "@/components/StatusChip";
import { ElementIcon } from "@/components/ElementIcon";
import { FadeInSection } from "@/components/FadeInSection";
import { WeekendActionPlan } from "@/components/WeekendActionPlan";
import { HindiPdfButton } from "@/components/HindiPdfButton";
import { ReportDownloadRow } from "@/components/ReportDownloadRow";
import { Home3DViewer } from "@/components/three/Home3DViewer";
import { PACKAGES } from "../../config/pricing";
import { BRAND } from "../../config/brand";

const SEVERITIES = ["major", "moderate", "minor"] as const;

/**
 * Shared by the owner's report page (/r/[slug]) and the read-only family
 * link (/f/[slug]) — `readOnly` strips owner-only actions (download, Hindi
 * PDF, ticking the action plan) but shows the same score and explanations.
 */
export async function ReportContent({
  report,
  order,
  readOnly = false,
  isPrint = false,
  langOverride,
  brandOverride,
}: {
  report: Report;
  order: Order;
  readOnly?: boolean;
  isPrint?: boolean;
  langOverride?: string;
  /** §14 broker/builder plan — white-labels the report with the broker's own brand name instead of BRAND.name. */
  brandOverride?: string;
}) {
  const brandName = brandOverride ?? BRAND.name;
  const firedRules: FiredRuleSnapshot[] = JSON.parse(report.firedRules);
  const label = scoreLabel(report.score);
  const afterLabel = scoreLabel(report.afterFixesScore);
  // The print job overrides the language to render a second-language PDF
  // (e.g. a Hindi PDF for a report whose default/display language is English).
  const lang = isPrint && langOverride === "hi" ? "hi" : isPrint && langOverride === "en" ? "en" : report.language;
  const entitlements = getEntitlements(order.packageKey);
  const rentedMode = report.mode === "rented";

  const planUrl = report.planAssetId
    ? await storage
        .getSignedUrl((await prisma.asset.findUnique({ where: { id: report.planAssetId } }))?.key ?? "", 3600)
        .catch(() => null)
    : null;

  const pdfUrl =
    report.status === "ready" && report.pdfAssetId
      ? await storage
          .getSignedUrl((await prisma.asset.findUnique({ where: { id: report.pdfAssetId } }))?.key ?? "", 3600)
          .catch(() => null)
      : null;

  const hindiPdfUrl =
    report.hindiPdfStatus === "ready" && report.pdfAssetIdHi
      ? await storage
          .getSignedUrl((await prisma.asset.findUnique({ where: { id: report.pdfAssetIdHi } }))?.key ?? "", 3600)
          .catch(() => null)
      : null;

  const plan = report.planJson ? PlanSchema.parse(JSON.parse(report.planJson)) : null;
  const roomTypesPresent = plan ? Array.from(new Set(plan.rooms.map((r) => r.type))) : [];

  // Same rotation + zone math the scoring engine itself uses (rotatePlanToNorth,
  // computeCentre, roomZoneOverlaps in engine.ts) — reused here only to *display*
  // where each room actually sits, never to re-derive a score.
  const roomZones: { id: string; type: RoomType; label?: string; zones: { zone: ZoneId8; overlap: number }[] }[] =
    plan && plan.rooms.length > 0 && report.directionDegrees !== null
      ? (() => {
          const rotated = rotatePlanToNorth(plan, report.directionDegrees!);
          const centre = computeCentre(rotated.outline).boundingRectCentre;
          return rotated.rooms.map((r, i) => ({
            id: r.id,
            type: r.type,
            label: plan.rooms[i].label,
            zones: (roomZoneOverlaps(r.polygon, centre, { minOverlap: 0.15 }) as { zone: ZoneId8; overlap: number }[]).sort(
              (a, b) => b.overlap - a.overlap
            ),
          }));
        })()
      : [];

  // "What's already good": every live rule for this mode that actually
  // applies to this plan (the room/door/corner/etc it checks is present)
  // but never fired — i.e. the engine looked and found no issue there.
  // Never fabricated: it's the same rule set and plan the findings above
  // came from, just read the other way round.
  const allRules: RuleRow[] = plan ? await loadRuleRows(report.mode).catch(() => []) : [];
  const firedRuleIds = new Set(firedRules.map((r) => r.ruleId));
  const goodRules = plan ? allRules.filter((r) => isRuleApplicable(r, plan, report.mode) && !firedRuleIds.has(r.id)) : [];

  const comparison: { draftId: string; label: string; score: number; afterFixesScore: number; isBest: boolean }[] | null =
    report.comparisonJson ? JSON.parse(report.comparisonJson) : null;

  const sorted = [...firedRules].sort((a, b) => severityRank(b.severity) - severityRank(a.severity));

  // Every remedy a buyer is entitled to see, across every finding — same
  // level/renter filter each issue card already applies, just gathered into
  // one table. Always rendered (print included), never behind `!isPrint`.
  const remedyRows = sorted.flatMap((rule) =>
    rule.fixes
      .filter((f) => (f.level <= 2 || entitlements.fixLevels34) && (!rentedMode || f.renterSafe))
      .map((fix) => ({ key: `${rule.ruleId}:${fix.id}`, element: rule.element, ...fix }))
  );

  const scoreDelta = report.afterFixesScore - report.score;
  const freeFixCount = new Set(sorted.flatMap((r) => r.fixes.filter((f) => f.level === 1).map((f) => f.id))).size;
  const majorCount = sorted.filter((r) => r.severity === "major").length;
  const packageLabel = PACKAGES[order.packageKey as keyof typeof PACKAGES]
    ? lang === "hi"
      ? PACKAGES[order.packageKey as keyof typeof PACKAGES].labelHi
      : PACKAGES[order.packageKey as keyof typeof PACKAGES].labelEn
    : null;

  // Exactly the same arithmetic as computeScore/computeAfterFixesScore
  // (scoring.ts) — shown as a table so the score isn't a black box.
  const scoreRows = sorted.map((rule) => {
    const bestFix = rule.fixes.reduce<typeof rule.fixes[number] | null>(
      (best, f) => (!best || f.restorePercent > best.restorePercent ? f : best),
      null
    );
    const deduction = rule.points * rule.roomWeight;
    const restores = bestFix ? deduction * bestFix.restorePercent : 0;
    return { ruleId: rule.ruleId, element: rule.element, severity: rule.severity, points: rule.points, roomWeight: rule.roomWeight, deduction, restores };
  });
  const totalDeduction = scoreRows.reduce((sum, r) => sum + r.deduction, 0);
  const totalRestores = scoreRows.reduce((sum, r) => sum + r.restores, 0);

  return (
    <>
      <header className="mb-8 text-center">
        <div className="mb-3 flex items-center justify-center gap-2">
          <p className="font-display text-lg text-ink-soft">{brandName}</p>
          {packageLabel ? (
            <span className="rounded-full border border-gold/40 bg-gold/10 px-2.5 py-0.5 text-xs font-medium text-ink-soft">
              {packageLabel}
            </span>
          ) : null}
        </div>
        <h1 className="font-display text-3xl text-ink sm:text-4xl">{lang === "hi" ? "आपकी वास्तु रिपोर्ट" : "Your Vastu report"}</h1>
        {readOnly ? (
          <p className="mt-2 text-xs text-ink-soft">
            {lang === "hi" ? "यह एक साझा की गई रिपोर्ट है (केवल देखने के लिए)" : "Shared with you (read-only)"}
          </p>
        ) : null}
        {report.mode === "plot" && report.directionLabel ? (
          <p className="mt-2 text-xs text-ink-soft">
            {lang === "hi" ? "सड़क: " : "Road: "}
            {report.directionLabel}
            {report.slopeDirectionLabel ? (lang === "hi" ? ` · ढलान: ${report.slopeDirectionLabel}` : ` · Slope: ${report.slopeDirectionLabel}`) : ""}
          </p>
        ) : null}
      </header>

      <div className="mb-10 overflow-hidden rounded-[var(--radius-lg)] border border-gold/30 bg-gradient-to-b from-gold/10 via-surface to-surface">
        <section className="flex flex-col items-center gap-6 px-6 pb-4 pt-8 sm:flex-row sm:justify-center">
          <ScoreDial score={report.score} label={label[lang]} disableAnimation={isPrint} />
          <div className="flex flex-col items-center text-ink-soft">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="h-6 w-6 rotate-90 sm:rotate-0" aria-hidden>
              <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="mt-1 text-sm">{lang === "hi" ? "सुधार के बाद" : "After fixes"}</span>
          </div>
          <ScoreDial score={report.afterFixesScore} label={afterLabel[lang]} ringColor="var(--good)" disableAnimation={isPrint} />
        </section>
        {scoreDelta > 0 ? (
          <p className="border-t border-gold/20 bg-surface/60 px-6 py-3 text-center text-[15px] text-ink">
            {lang === "hi"
              ? `नीचे दिए गए सुधार अपनाकर आप अपना स्कोर ${scoreDelta} अंक तक बढ़ा सकते हैं।`
              : `Working through the fixes below could raise your score by up to ${scoreDelta} points.`}
          </p>
        ) : null}
      </div>

      {comparison ? (
        <section className="mb-10">
          <h2 className="mb-4 text-center font-display text-2xl text-ink">
            {lang === "hi" ? "प्लान की तुलना" : "Comparing your plans"}
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {comparison.map((c) => (
              <div
                key={c.draftId}
                className={`relative rounded-[var(--radius-md)] border p-4 text-center ${
                  c.isBest ? "border-saffron bg-saffron/5" : "border-gold/30 bg-surface"
                }`}
              >
                {c.isBest ? (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-saffron px-3 py-1 text-xs font-semibold text-white">
                    {lang === "hi" ? "सर्वश्रेष्ठ वास्तु" : "Best Vastu"}
                  </span>
                ) : null}
                <p className="mb-2 font-display text-lg text-ink">{c.label}</p>
                <p className="text-2xl font-semibold text-ink">{c.score}</p>
                <p className="text-xs text-ink-soft">
                  {lang === "hi" ? `सुधार के बाद ${c.afterFixesScore}` : `${c.afterFixesScore} after fixes`}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-4 overflow-x-auto rounded-[var(--radius-md)] border border-gold/30">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="bg-gold/10 text-ink-soft">
                  <th className="px-4 py-2.5 font-medium">{lang === "hi" ? "प्लान" : "Plan"}</th>
                  <th className="px-4 py-2.5 font-medium">{lang === "hi" ? "वर्तमान स्कोर" : "Current score"}</th>
                  <th className="px-4 py-2.5 font-medium">{lang === "hi" ? "सुधार के बाद" : "After fixes"}</th>
                  <th className="px-4 py-2.5 font-medium">{lang === "hi" ? "सुधार की गुंजाइश" : "Improvement room"}</th>
                </tr>
              </thead>
              <tbody>
                {comparison.map((c, i) => (
                  <tr key={c.draftId} className={i % 2 === 0 ? "bg-surface" : "bg-bg/40"}>
                    <td className="px-4 py-2.5 font-medium text-ink">
                      {c.label}
                      {c.isBest ? <span className="ml-2 text-xs font-semibold text-saffron">★ {lang === "hi" ? "सर्वश्रेष्ठ" : "Best"}</span> : null}
                    </td>
                    <td className="px-4 py-2.5 text-ink">{c.score}</td>
                    <td className="px-4 py-2.5 text-ink">{c.afterFixesScore}</td>
                    <td className="px-4 py-2.5 text-ink-soft">+{c.afterFixesScore - c.score}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      <div className="mb-10 grid grid-cols-3 gap-3 text-center">
        <StatTile value={sorted.length} label={lang === "hi" ? "कुल निष्कर्ष" : "Total findings"} />
        <StatTile value={majorCount} label={lang === "hi" ? "प्रमुख" : "Major"} accent="var(--alert)" />
        <StatTile value={freeFixCount} label={lang === "hi" ? "मुफ़्त सुधार" : "Free fixes"} accent="var(--good)" />
      </div>

      <p className="mb-10 rounded-[var(--radius-md)] border border-gold/30 bg-surface p-5 text-center text-[17px] text-ink">
        {lang === "hi"
          ? `आपके घर में ${sorted.length} बातें हैं जिन पर पारंपरिक वास्तु के अनुसार ध्यान दिया जा सकता है — नीचे हर एक को आसान सुधारों के साथ समझाया गया है।`
          : `Your home has ${sorted.length} thing${sorted.length === 1 ? "" : "s"} traditional Vastu would flag — each is explained below with fixes that need no demolition.`}
      </p>

      {!isPrint && !readOnly ? (
        <div className="mb-10">
          <ReportDownloadRow slug={report.slug} pdfUrl={pdfUrl} />
        </div>
      ) : null}

      {plan && !isPrint ? (
        <div className="mb-10">
          <Home3DViewer plan={plan} firedRules={firedRules} planImageUrl={planUrl} />
        </div>
      ) : planUrl ? (
        // Print/PDF rendering: a static image is far more reliable than WebGL inside a headless print job.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={planUrl} alt="Your floor plan" className="mb-10 w-full rounded-[var(--radius-md)] border border-gold/30" />
      ) : null}

      {roomZones.length > 0 ? (
        <FadeInSection disableMotion={isPrint} className="mb-10">
          <h2 className="mb-1 font-display text-2xl text-ink">
            {lang === "hi" ? "कमरे किस दिशा में हैं" : "Where each room actually sits"}
          </h2>
          <p className="mb-4 text-sm text-ink-soft">
            {lang === "hi"
              ? "आपके मुख्य दरवाज़े की दिशा के अनुसार, हर कमरे की वास्तविक कम्पास स्थिति।"
              : "Each room's real compass position, calculated from your main door's direction."}
          </p>
          <div className="overflow-x-auto rounded-[var(--radius-md)] border border-gold/30">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="bg-gold/10 text-ink-soft">
                  <th className="px-4 py-2.5 font-medium">{lang === "hi" ? "कमरा" : "Room"}</th>
                  <th className="px-4 py-2.5 font-medium">{lang === "hi" ? "दिशा" : "Compass position"}</th>
                </tr>
              </thead>
              <tbody>
                {roomZones.map((r, i) => (
                  <tr key={r.id} className={i % 2 === 0 ? "bg-surface" : "bg-bg/40"}>
                    <td className="px-4 py-2.5 font-medium capitalize text-ink">
                      {r.label || (lang === "hi" ? ROOM_TYPE_LABELS[r.type].hi : ROOM_TYPE_LABELS[r.type].en)}
                    </td>
                    <td className="px-4 py-2.5 text-ink-soft">
                      {r.zones.length > 0
                        ? r.zones.map((z) => `${zoneLabel(z.zone, lang)} (${Math.round(z.overlap * 100)}%)`).join(lang === "hi" ? ", " : ", ")
                        : lang === "hi"
                          ? "केंद्र के पास"
                          : "near the centre"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </FadeInSection>
      ) : null}

      <section className="mb-10 flex flex-col gap-8">
        {SEVERITIES.map((sev) => {
          const rules = sorted.filter((r) => r.severity === sev);
          if (rules.length === 0) return null;
          return (
            <div key={sev} className="flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ background: sev === "major" ? "var(--alert)" : sev === "moderate" ? "var(--warn)" : "var(--gold)" }}
                  aria-hidden
                />
                <h2 className="font-display text-xl text-ink">
                  {severityGroupLabel(sev, lang)} <span className="text-ink-soft">({rules.length})</span>
                </h2>
              </div>
              {rules.map((rule) => (
                <FadeInSection key={rule.ruleId} disableMotion={isPrint}>
                  <article
                    className="rounded-[var(--radius-md)] border-l-4 border border-gold/30 bg-surface p-5"
                    style={{ borderLeftColor: sev === "major" ? "var(--alert)" : sev === "moderate" ? "var(--warn)" : "var(--gold)" }}
                  >
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold/15 text-ink">
                          <ElementIcon element={rule.element} />
                        </span>
                        <h3 className="font-display text-xl capitalize text-ink">{rule.element.replace(/_/g, " ")}</h3>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <StatusChip status={rule.severity === "major" ? "alert" : "warn"} label={severityLabel(rule.severity, lang)} />
                        <span className="text-xs text-ink-soft">
                          {lang === "hi" ? `−${rule.points} अंक` : `−${rule.points} pts`}
                        </span>
                      </div>
                    </div>
                    <p className="mb-4 text-[15px] text-ink-soft">{lang === "hi" ? rule.explanationHi : rule.explanationEn}</p>
                    <ul className="flex flex-col gap-2">
                      {rule.fixes
                        .filter((f) => (f.level <= 2 || entitlements.fixLevels34) && (!rentedMode || f.renterSafe))
                        .map((fix) => (
                          <li key={fix.id} className="rounded-[var(--radius-sm)] bg-bg/60 p-3 text-[15px]">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex rounded-full bg-gold/20 px-2 py-0.5 text-xs font-semibold text-ink">
                                {fixLevelLabel(fix.level, lang)}
                              </span>
                              {fix.costRange ? (
                                <span className="inline-flex rounded-full border border-gold/30 px-2 py-0.5 text-xs text-ink-soft">
                                  {fix.costRange}
                                </span>
                              ) : null}
                              <span className="text-xs text-ink-soft">
                                {lang === "hi"
                                  ? `~${Math.round(fix.restorePercent * 100)}% असर बहाल`
                                  : `restores ~${Math.round(fix.restorePercent * 100)}% of this`}
                              </span>
                            </div>
                            <p className="mt-1.5">{lang === "hi" ? fix.textHi : fix.textEn}</p>
                            {fix.safetyNote ? <p className="mt-1 text-xs text-alert">{fix.safetyNote}</p> : null}
                          </li>
                        ))}
                      {!entitlements.fixLevels34 && rule.fixes.some((f) => f.level >= 3) ? (
                        <li className="rounded-[var(--radius-sm)] bg-bg/60 p-3 text-[15px] text-ink-soft">
                          {lang === "hi" ? "और सुधार Complete में उपलब्ध हैं।" : "More fixes are available with Complete."}
                        </li>
                      ) : null}
                    </ul>
                  </article>
                </FadeInSection>
              ))}
            </div>
          );
        })}
      </section>

      {goodRules.length > 0 ? (
        <FadeInSection disableMotion={isPrint} className="mb-10">
          <div className="mb-4 flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: "var(--good)" }} aria-hidden />
            <h2 className="font-display text-xl text-ink">
              {lang === "hi" ? "पहले से अच्छा क्या है" : "What's already good"} <span className="text-ink-soft">({goodRules.length})</span>
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {goodRules.map((rule) => (
              <div
                key={rule.id}
                className="flex items-start gap-3 rounded-[var(--radius-md)] border-l-4 border border-gold/30 bg-surface p-4"
                style={{ borderLeftColor: "var(--good)" }}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-good/15 text-good">
                  <ElementIcon element={rule.element} />
                </span>
                <div>
                  <div className="mb-1 flex items-center gap-2">
                    <span className="font-medium capitalize text-ink">{rule.element.replace(/_/g, " ")}</span>
                    <StatusChip status="good" label={lang === "hi" ? "ठीक है" : "Looking good"} />
                  </div>
                  <p className="text-sm text-ink-soft">{goodCopy(rule, lang)}</p>
                </div>
              </div>
            ))}
          </div>
        </FadeInSection>
      ) : null}

      <FadeInSection disableMotion={isPrint} className="mb-10">
        <h2 className="mb-1 font-display text-2xl text-ink">
          {lang === "hi" ? "आपका स्कोर कैसे निकला" : "How your score was calculated"}
        </h2>
        <p className="mb-4 text-sm text-ink-soft">
          {lang === "hi"
            ? `शुरुआती स्कोर 100 से, हर निष्कर्ष उसके महत्व के अनुसार अंक घटाता है।`
            : `Starting from 100, each finding below subtracts points based on how much it matters.`}
        </p>
        <div className="overflow-x-auto rounded-[var(--radius-md)] border border-gold/30">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="bg-gold/10 text-ink-soft">
                <th className="px-4 py-2.5 font-medium">{lang === "hi" ? "तत्व" : "Element"}</th>
                <th className="px-4 py-2.5 font-medium">{lang === "hi" ? "गंभीरता" : "Severity"}</th>
                <th className="px-4 py-2.5 text-right font-medium">{lang === "hi" ? "अंक घटे" : "Points lost"}</th>
                <th className="px-4 py-2.5 text-right font-medium">{lang === "hi" ? "सुधार से वापस" : "Best fix restores"}</th>
              </tr>
            </thead>
            <tbody>
              {scoreRows.map((r, i) => (
                <tr key={r.ruleId} className={i % 2 === 0 ? "bg-surface" : "bg-bg/40"}>
                  <td className="px-4 py-2.5 font-medium capitalize text-ink">{r.element.replace(/_/g, " ")}</td>
                  <td className="px-4 py-2.5 text-ink-soft">{severityLabel(r.severity, lang)}</td>
                  <td className="px-4 py-2.5 text-right text-alert">−{r.deduction.toFixed(1)}</td>
                  <td className="px-4 py-2.5 text-right text-good">+{r.restores.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-gold/30 font-semibold">
                <td className="px-4 py-2.5 text-ink" colSpan={2}>
                  {lang === "hi" ? `100 से शुरू → अंतिम स्कोर ${report.score}` : `Starting 100 → final score ${report.score}`}
                </td>
                <td className="px-4 py-2.5 text-right text-alert">−{totalDeduction.toFixed(1)}</td>
                <td className="px-4 py-2.5 text-right text-good">+{totalRestores.toFixed(1)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </FadeInSection>

      <FadeInSection disableMotion={isPrint} className="mb-10">
        <h2 className="mb-1 font-display text-2xl text-ink">{lang === "hi" ? "वीकेंड एक्शन प्लान" : "Weekend action plan"}</h2>
        <p className="mb-4 text-sm text-ink-soft">
          {lang === "hi"
            ? "सबसे ज़्यादा असर वाले और सबसे आसान सुधार पहले — एक-एक करके टिक करें और अपना स्कोर बढ़ते हुए देखें।"
            : "Sorted by the best impact for the least effort — tick them off one by one and watch your score climb."}
        </p>
        <WeekendActionPlan
          reportSlug={report.slug}
          firedRules={firedRules}
          initialSelected={report.selectedFixes ? JSON.parse(report.selectedFixes) : []}
          rentedMode={rentedMode}
          readOnly={readOnly}
          isPrint={isPrint}
          lang={lang}
        />
      </FadeInSection>

      {entitlements.placementGuide && roomTypesPresent.length > 0 ? (
        <FadeInSection disableMotion={isPrint} className="mb-10 rounded-[var(--radius-md)] border border-gold/30 bg-surface p-5">
          <h2 className="mb-1 font-display text-2xl text-ink">{lang === "hi" ? "कमरा-वार प्लेसमेंट गाइड" : "Room-by-room placement guide"}</h2>
          <p className="mb-4 text-sm text-ink-soft">
            {lang === "hi"
              ? "आपके प्लान में मौजूद हर कमरे के लिए पारंपरिक सलाह।"
              : "Traditional guidance for every room type found in your plan."}
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {roomTypesPresent
              .filter((t) => PLACEMENT_GUIDE[t])
              .map((t) => (
                <div key={t} className="flex gap-3 rounded-[var(--radius-sm)] bg-bg/60 p-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold/15 text-ink">
                    <ElementIcon element={t} />
                  </span>
                  <p className="text-[15px]">
                    <span className="block font-medium capitalize text-ink">{t.replace(/_/g, " ")}</span>
                    <span className="text-ink-soft">{lang === "hi" ? PLACEMENT_GUIDE[t]?.hi : PLACEMENT_GUIDE[t]?.en}</span>
                  </p>
                </div>
              ))}
          </div>
        </FadeInSection>
      ) : null}

      {entitlements.colourScheme && roomTypesPresent.length > 0 ? (
        <FadeInSection disableMotion={isPrint} className="mb-10 rounded-[var(--radius-md)] border border-gold/30 bg-surface p-5">
          <h2 className="mb-1 font-display text-2xl text-ink">{lang === "hi" ? "हर कमरे के लिए रंग योजना" : "Colour scheme for each room"}</h2>
          <p className="mb-4 text-sm text-ink-soft">
            {lang === "hi" ? "हर कमरे की ऊर्जा से मेल खाते रंग सुझाव।" : "Colour suggestions that match each room's traditional energy."}
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {roomTypesPresent
              .filter((t) => COLOUR_SCHEME[t])
              .map((t) => (
                <div key={t} className="flex gap-3 rounded-[var(--radius-sm)] bg-bg/60 p-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold/15 text-ink">
                    <ElementIcon element={t} />
                  </span>
                  <p className="text-[15px]">
                    <span className="block font-medium capitalize text-ink">{t.replace(/_/g, " ")}</span>
                    <span className="text-ink-soft">{lang === "hi" ? COLOUR_SCHEME[t]?.hi : COLOUR_SCHEME[t]?.en}</span>
                  </p>
                </div>
              ))}
          </div>
        </FadeInSection>
      ) : null}

      {remedyRows.length > 0 ? (
        <FadeInSection disableMotion={isPrint} className="mb-10 rounded-[var(--radius-md)] border border-gold/30 bg-surface p-5">
          <h2 className="mb-1 font-display text-2xl text-ink">
            {lang === "hi" ? "सभी उपाय और सुझाए गए सुधार" : "All remedies & suggested corrections"}
          </h2>
          <p className="mb-4 text-sm text-ink-soft">
            {lang === "hi"
              ? "आपकी रिपोर्ट में हर निष्कर्ष के लिए सभी सुझाए गए उपाय, एक ही जगह।"
              : "Every suggested fix for every finding in this report, gathered in one place."}
          </p>
          <div className="overflow-x-auto rounded-[var(--radius-md)] border border-gold/30">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="bg-gold/10 text-ink-soft">
                  <th className="px-4 py-2.5 font-medium">{lang === "hi" ? "तत्व" : "Element"}</th>
                  <th className="px-4 py-2.5 font-medium">{lang === "hi" ? "सुझाया गया सुधार" : "Suggested correction"}</th>
                  <th className="px-4 py-2.5 font-medium">{lang === "hi" ? "प्रयास" : "Effort"}</th>
                  <th className="px-4 py-2.5 text-right font-medium">{lang === "hi" ? "असर बहाल" : "Restores"}</th>
                </tr>
              </thead>
              <tbody>
                {remedyRows.map((r, i) => (
                  <tr key={r.key} className={i % 2 === 0 ? "bg-surface" : "bg-bg/40"}>
                    <td className="px-4 py-2.5 align-top font-medium capitalize text-ink">{r.element.replace(/_/g, " ")}</td>
                    <td className="px-4 py-2.5 align-top text-ink">
                      {lang === "hi" ? r.textHi : r.textEn}
                      {r.costRange ? <span className="ml-2 text-xs text-ink-soft">({r.costRange})</span> : null}
                      {r.safetyNote ? <span className="mt-1 block text-xs text-alert">{r.safetyNote}</span> : null}
                    </td>
                    <td className="px-4 py-2.5 align-top whitespace-nowrap text-ink-soft">{fixLevelLabel(r.level, lang)}</td>
                    <td className="px-4 py-2.5 align-top text-right text-good">{Math.round(r.restorePercent * 100)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!entitlements.fixLevels34 && sorted.some((r) => r.fixes.some((f) => f.level >= 3)) ? (
            <p className="mt-3 text-xs text-ink-soft">
              {lang === "hi" ? "और बड़े उपाय Complete में उपलब्ध हैं।" : "Larger-effort corrections are available with Complete."}
            </p>
          ) : null}
        </FadeInSection>
      ) : null}

      {!isPrint && !readOnly && entitlements.hindiPdf ? (
        <section className="mb-10">
          <HindiPdfButton slug={report.slug} initialStatus={report.hindiPdfStatus} initialDownloadUrl={hindiPdfUrl} />
        </section>
      ) : null}

      <footer className="mt-12 rounded-[var(--radius-md)] border border-gold/30 bg-surface p-5 text-center text-sm text-ink-soft">
        {lang === "hi"
          ? "यह पारंपरिक वास्तु मार्गदर्शन है। दीवार, गैस, बिजली या पाइपलाइन से जुड़े किसी भी काम के लिए योग्य पेशेवर से सलाह लें।"
          : "This is traditional Vastu guidance, not a medical, financial or legal prediction. For any work involving walls, gas, wiring or plumbing, consult a qualified professional."}
      </footer>
    </>
  );
}

function StatTile({ value, label, accent }: { value: number; label: string; accent?: string }) {
  return (
    <div className="rounded-[var(--radius-sm)] border border-gold/30 bg-surface py-4">
      <p className="font-display text-2xl text-ink" style={accent ? { color: accent } : undefined}>
        {value}
      </p>
      <p className="mt-0.5 text-xs text-ink-soft">{label}</p>
    </div>
  );
}

function severityRank(s: string): number {
  return s === "major" ? 3 : s === "moderate" ? 2 : 1;
}

function severityLabel(s: string, lang: "en" | "hi"): string {
  const map: Record<string, { en: string; hi: string }> = {
    major: { en: "Major", hi: "प्रमुख" },
    moderate: { en: "Moderate", hi: "मध्यम" },
    minor: { en: "Minor", hi: "मामूली" },
  };
  return map[s]?.[lang] ?? s;
}

function severityGroupLabel(s: string, lang: "en" | "hi"): string {
  const map: Record<string, { en: string; hi: string }> = {
    major: { en: "Major findings", hi: "प्रमुख निष्कर्ष" },
    moderate: { en: "Moderate findings", hi: "मध्यम निष्कर्ष" },
    minor: { en: "Minor findings", hi: "मामूली निष्कर्ष" },
  };
  return map[s]?.[lang] ?? s;
}

function fixLevelLabel(level: number, lang: "en" | "hi"): string {
  const map: Record<number, { en: string; hi: string }> = {
    1: { en: "Free", hi: "मुफ़्त" },
    2: { en: "Under ₹500", hi: "₹500 से कम" },
    3: { en: "Under ₹5,000", hi: "₹5,000 से कम" },
    4: { en: "Major work", hi: "बड़ा काम" },
  };
  return map[level]?.[lang] ?? `Level ${level}`;
}

const ZONE_LABEL: Record<string, { en: string; hi: string }> = {
  N: { en: "North", hi: "उत्तर" },
  NE: { en: "North-East", hi: "उत्तर-पूर्व" },
  E: { en: "East", hi: "पूर्व" },
  SE: { en: "South-East", hi: "दक्षिण-पूर्व" },
  S: { en: "South", hi: "दक्षिण" },
  SW: { en: "South-West", hi: "दक्षिण-पश्चिम" },
  W: { en: "West", hi: "पश्चिम" },
  NW: { en: "North-West", hi: "उत्तर-पश्चिम" },
};

function zoneLabel(zone: string, lang: "en" | "hi"): string {
  return ZONE_LABEL[zone]?.[lang] ?? zone;
}

/** Whether `rule`'s condition even checks something this plan has (a room of that type, a door, a corner...), regardless of whether it fired. */
function isRuleApplicable(rule: RuleRow, plan: Plan, mode: string): boolean {
  const condition = rule.condition;
  if (!condition) return false; // admin-only rules (e.g. "stove") were never evaluated either way
  switch (condition.kind) {
    case "room":
      return plan.rooms.some((r) => r.type === condition.roomType);
    case "point":
      return condition.source === "main_door"; // the only point source any seeded rule actually uses
    case "centre":
      return true; // every plan has a Brahmasthan to check
    case "corner":
      return true; // every outline has four corners to check
    case "slope":
      return mode === "plot";
    default:
      return false;
  }
}

const GOOD_COPY: Record<string, { en: string; hi: string }> = {
  kitchen: { en: "Your kitchen is already in a favourable zone.", hi: "आपकी रसोई पहले से ही एक अनुकूल क्षेत्र में है।" },
  main_door: { en: "Your main door already faces a favourable direction.", hi: "आपका मुख्य दरवाज़ा पहले से ही एक अनुकूल दिशा में है।" },
  master_bedroom: { en: "Your master bedroom is already in a favourable zone.", hi: "आपका मास्टर बेडरूम पहले से ही एक अनुकूल क्षेत्र में है।" },
  toilet: { en: "This toilet isn't in a zone traditional Vastu flags.", hi: "यह शौचालय किसी चिह्नित क्षेत्र में नहीं है।" },
  puja: { en: "Your puja space is already well placed.", hi: "आपका पूजा स्थान पहले से ही सही जगह पर है।" },
  staircase: { en: "Your staircase doesn't start from a flagged zone.", hi: "आपकी सीढ़ी किसी चिह्नित क्षेत्र से शुरू नहीं होती।" },
  centre: { en: "Your home's centre (Brahmasthan) is kept open and light.", hi: "आपके घर का केंद्र (ब्रह्मस्थान) खुला और हल्का रखा गया है।" },
  balcony: { en: "Your balcony is already well placed.", hi: "आपकी बालकनी पहले से ही सही जगह पर है।" },
  cash_counter: { en: "Your cash counter is already well placed.", hi: "आपका कैश काउंटर पहले से ही सही जगह पर है।" },
  owner_seat: { en: "Your seat is already well placed.", hi: "आपकी सीट पहले से ही सही जगह पर है।" },
  stock_area: { en: "Your stock area is already well placed.", hi: "आपका स्टॉक क्षेत्र पहले से ही सही जगह पर है।" },
  slope: { en: "Your plot's slope already directs water toward a favourable direction.", hi: "आपके प्लॉट की ढलान पहले से ही पानी को एक अनुकूल दिशा में ले जाती है।" },
};

function goodCopy(rule: RuleRow, lang: "en" | "hi"): string {
  if (rule.condition?.kind === "corner") {
    const corner = rule.condition.corner;
    return lang === "hi"
      ? `${zoneLabel(corner, "hi")} कोना कटा या बढ़ा हुआ नहीं है।`
      : `Your ${zoneLabel(corner, "en")} corner isn't missing or extended.`;
  }
  return GOOD_COPY[rule.element]?.[lang] ?? (lang === "hi" ? "यहाँ कोई समस्या नहीं मिली।" : "No issue found here.");
}
