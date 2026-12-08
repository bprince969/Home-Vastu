import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { scoreLabel } from "@/lib/vastu/scoring";
import { ScoreDial } from "@/components/ScoreDial";
import { Mandala } from "@/components/Mandala";
import { BRAND } from "../../../../config/brand";

export const metadata = { robots: { index: false, follow: false } };
export const instant = false;

/**
 * §12 share card source — screenshotted by /api/reports/[slug]/share-card.
 * Deliberately never shows the floor plan, only the score + brand.
 */
export default async function ShareCardPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const report = await prisma.report.findUnique({ where: { slug } });
  if (!report) notFound();

  const label = scoreLabel(report.afterFixesScore);

  return (
    <div className="relative flex h-[540px] w-[540px] flex-col items-center justify-center gap-6 overflow-hidden bg-[var(--bg)]">
      <Mandala className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-50" size={520} />
      <p className="relative font-display text-2xl text-ink-soft">{BRAND.name}</p>
      <div className="relative">
        {/* Pure screenshot target (see /api/reports/[slug]/share-card) — the
            count-up animation would otherwise get captured mid-count. */}
        <ScoreDial score={report.afterFixesScore} label={label[report.language]} size={220} ringColor="var(--good)" disableAnimation />
      </div>
      <p className="relative max-w-xs text-center text-lg text-ink">
        {report.language === "hi" ? "मेरे घर का वास्तु स्कोर" : "My home's Vastu score"}
      </p>
    </div>
  );
}
