import { prisma } from "@/lib/prisma";
import { RetryJobButton } from "@/components/admin/RetryJobButton";

// Always behind admin auth and always reads fresh data — never prerendered.
export const instant = false;

// §5.4 — each target is step-to-previous-step, matching the brief's funnel table.
const FUNNEL_STEPS = [
  { name: "landing_view", label: "Landing view", targetFromPrev: null },
  { name: "upload_started", label: "Upload started", targetFromPrev: 40 },
  { name: "direction_confirmed", label: "Rooms/direction confirmed", targetFromPrev: 70 },
  { name: "score_seen", label: "Score seen", targetFromPrev: 85 },
  { name: "purchase", label: "Paid", targetFromPrev: 12 },
] as const;

const AD_CLICK_TO_PAID_TARGET = 3; // §5.4 — approximated here as landing_view -> purchase (no per-campaign click tracking yet)

export default async function AdminDashboard() {
  const counts = await prisma.event.groupBy({ by: ["name"], _count: { name: true } });
  const countMap = new Map(counts.map((c) => [c.name, c._count.name]));

  const landingViews = countMap.get("landing_view") ?? 0;
  const purchases = countMap.get("purchase") ?? 0;
  const [totalRevenue, paidOrders, campaigns] = await Promise.all([
    prisma.order.aggregate({ where: { status: "paid" }, _sum: { amountPaise: true } }),
    prisma.order.count({ where: { status: "paid" } }),
    prisma.draft.groupBy({ by: ["campaignSlug"], _count: { campaignSlug: true } }),
  ]);

  const adClickToPaidRate = landingViews > 0 ? (purchases / landingViews) * 100 : null;

  // §14 "deeper analytics" — revenue by package and by mode.
  const [paidOrdersByPackage, paidOrdersWithMode, aiUsage, failedJobs] = await Promise.all([
    prisma.order.groupBy({ by: ["packageKey"], where: { status: "paid" }, _sum: { amountPaise: true }, _count: true }),
    prisma.order.findMany({ where: { status: "paid" }, select: { amountPaise: true, draft: { select: { mode: true } } } }),
    prisma.aiUsage.findMany({ orderBy: { createdAt: "desc" }, take: 500 }),
    prisma.job.findMany({ where: { status: "failed" }, orderBy: { updatedAt: "desc" }, take: 50 }),
  ]);

  const revenueByMode = new Map<string, { revenuePaise: number; count: number }>();
  for (const o of paidOrdersWithMode) {
    const key = o.draft.mode;
    const entry = revenueByMode.get(key) ?? { revenuePaise: 0, count: 0 };
    entry.revenuePaise += o.amountPaise;
    entry.count += 1;
    revenueByMode.set(key, entry);
  }

  const aiCostByDay = new Map<string, number>();
  for (const u of aiUsage) {
    const day = u.createdAt.toISOString().slice(0, 10);
    aiCostByDay.set(day, (aiCostByDay.get(day) ?? 0) + u.costUsd);
  }
  const aiCostRows = Array.from(aiCostByDay.entries()).sort((a, b) => (a[0] < b[0] ? 1 : -1)).slice(0, 14);

  return (
    <div className="flex flex-col gap-8">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <StatCard label="Revenue (paid orders)" value={`₹${Math.round((totalRevenue._sum.amountPaise ?? 0) / 100).toLocaleString("en-IN")}`} />
        <StatCard label="Paid orders" value={String(paidOrders)} />
        <StatCard label="Landing views" value={String(landingViews)} />
        <StatCard
          label="Ad click → paid (approx.)"
          value={adClickToPaidRate === null ? "—" : `${adClickToPaidRate.toFixed(1)}%`}
          warn={adClickToPaidRate !== null && adClickToPaidRate < AD_CLICK_TO_PAID_TARGET}
        />
      </div>

      <section className="rounded-2xl border border-gold/20 bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold">Funnel (step-over-step)</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-ink-soft">
              <th className="py-2">Step</th>
              <th className="py-2">Count</th>
              <th className="py-2">Rate from previous step</th>
              <th className="py-2">Target</th>
            </tr>
          </thead>
          <tbody>
            {FUNNEL_STEPS.map((step, i) => {
              const count = countMap.get(step.name) ?? 0;
              const prevCount = i > 0 ? countMap.get(FUNNEL_STEPS[i - 1].name) ?? 0 : null;
              const rate = prevCount !== null && prevCount > 0 ? (count / prevCount) * 100 : null;
              const belowTarget = step.targetFromPrev !== null && rate !== null && rate < step.targetFromPrev;
              return (
                <tr key={step.name} className="border-t border-gold/10">
                  <td className="py-2">{step.label}</td>
                  <td className="py-2">{count}</td>
                  <td className={`py-2 ${belowTarget ? "text-alert" : rate !== null ? "text-good" : ""}`}>
                    {rate === null ? "—" : `${rate.toFixed(1)}%`}
                  </td>
                  <td className="py-2 text-ink-soft">{step.targetFromPrev ? `≥ ${step.targetFromPrev}%` : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <section className="rounded-2xl border border-gold/20 bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold">Drafts by campaign</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-ink-soft">
              <th className="py-2">Campaign slug</th>
              <th className="py-2">Drafts started</th>
            </tr>
          </thead>
          <tbody>
            {campaigns.map((c) => (
              <tr key={c.campaignSlug ?? "none"} className="border-t border-gold/10">
                <td className="py-2">{c.campaignSlug ?? "(direct / no campaign)"}</td>
                <td className="py-2">{c._count.campaignSlug}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <section className="rounded-2xl border border-gold/20 bg-white p-6">
          <h2 className="mb-4 text-lg font-semibold">Revenue by package</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-ink-soft">
                <th className="py-2">Package</th>
                <th className="py-2">Orders</th>
                <th className="py-2">Revenue</th>
              </tr>
            </thead>
            <tbody>
              {paidOrdersByPackage.map((p) => (
                <tr key={p.packageKey} className="border-t border-gold/10">
                  <td className="py-2 capitalize">{p.packageKey}</td>
                  <td className="py-2">{p._count}</td>
                  <td className="py-2">₹{Math.round((p._sum.amountPaise ?? 0) / 100).toLocaleString("en-IN")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="rounded-2xl border border-gold/20 bg-white p-6">
          <h2 className="mb-4 text-lg font-semibold">Revenue by mode</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-ink-soft">
                <th className="py-2">Mode</th>
                <th className="py-2">Orders</th>
                <th className="py-2">Revenue</th>
              </tr>
            </thead>
            <tbody>
              {Array.from(revenueByMode.entries()).map(([mode, v]) => (
                <tr key={mode} className="border-t border-gold/10">
                  <td className="py-2 capitalize">{mode.replace("_", " ")}</td>
                  <td className="py-2">{v.count}</td>
                  <td className="py-2">₹{Math.round(v.revenuePaise / 100).toLocaleString("en-IN")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      <section className="rounded-2xl border border-gold/20 bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold">AI cost per day (last 14 days with usage)</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-ink-soft">
              <th className="py-2">Day</th>
              <th className="py-2">Cost (USD)</th>
            </tr>
          </thead>
          <tbody>
            {aiCostRows.length === 0 ? (
              <tr>
                <td colSpan={2} className="py-6 text-center text-ink-soft">
                  No AI usage logged yet.
                </td>
              </tr>
            ) : (
              aiCostRows.map(([day, cost]) => (
                <tr key={day} className="border-t border-gold/10">
                  <td className="py-2">{day}</td>
                  <td className="py-2">${cost.toFixed(4)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>

      <section className="rounded-2xl border border-gold/20 bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold">Failed jobs ({failedJobs.length})</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-ink-soft">
              <th className="py-2">Type</th>
              <th className="py-2">Last error</th>
              <th className="py-2">Attempts</th>
              <th className="py-2"></th>
            </tr>
          </thead>
          <tbody>
            {failedJobs.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-6 text-center text-ink-soft">
                  No failed jobs.
                </td>
              </tr>
            ) : (
              failedJobs.map((j) => (
                <tr key={j.id} className="border-t border-gold/10">
                  <td className="py-2">{j.type}</td>
                  <td className="max-w-xs truncate py-2 text-alert" title={j.lastError ?? ""}>
                    {j.lastError}
                  </td>
                  <td className="py-2">{j.attempts}</td>
                  <td className="py-2">
                    <RetryJobButton jobId={j.id} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}

function StatCard({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="rounded-2xl border border-gold/20 bg-white p-6">
      <p className="text-sm text-ink-soft">{label}</p>
      <p className={`mt-1 text-2xl font-semibold ${warn ? "text-alert" : ""}`}>{value}</p>
    </div>
  );
}
