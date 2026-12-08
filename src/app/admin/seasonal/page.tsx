import { prisma } from "@/lib/prisma";
import { SeasonalCampaignButtons } from "@/components/admin/SeasonalCampaignButtons";

export const instant = false;

export default async function AdminSeasonalPage() {
  const sends = await prisma.seasonalCampaignSend.groupBy({ by: ["campaignKey"], _count: true });
  const countByKey = new Map(sends.map((s) => [s.campaignKey, s._count]));

  return (
    <div className="rounded-2xl border border-gold/20 bg-white p-6">
      <h1 className="mb-2 text-lg font-semibold">Seasonal reminders</h1>
      <p className="mb-4 text-sm text-ink-soft">
        Consent-only, practical checklists — no predictions (§12). Admin-triggered: send once a year, around the
        actual date, since Diwali&apos;s date isn&apos;t computable without a lunar calendar. Re-clicking is safe — it
        never re-sends to a buyer who&apos;s already had this campaign.
      </p>
      <SeasonalCampaignButtons
        sentCounts={{
          diwali_cleaning: countByKey.get("diwali_cleaning") ?? 0,
          griha_pravesh: countByKey.get("griha_pravesh") ?? 0,
        }}
      />
    </div>
  );
}
