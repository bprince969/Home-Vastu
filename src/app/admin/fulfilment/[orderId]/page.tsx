import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { storage } from "@/lib/storage";
import { FulfilmentForm } from "@/components/admin/FulfilmentForm";
import type { Fix } from "@/lib/vastu/types";

export const instant = false;

export default async function FulfilOrderPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { draft: { include: { planAsset: true } } } });
  if (!order) notFound();

  const rulesRaw = await prisma.rule.findMany({ where: { ruleSet: order.draft.mode }, orderBy: { element: "asc" } });
  const rules = rulesRaw.map((r) => ({
    id: r.id,
    element: r.element,
    severity: r.severity as "major" | "moderate" | "minor",
    points: r.points,
    roomWeight: r.roomWeight,
    explanationEn: r.explanationEn,
    fixes: JSON.parse(r.fixes) as Fix[],
  }));

  const planUrl = order.draft.planAsset ? await storage.getSignedUrl(order.draft.planAsset.key, 3600) : null;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-lg font-semibold">Build report for {order.buyerName ?? order.buyerPhone ?? order.buyerEmail}</h1>

      {planUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={planUrl} alt="Buyer's floor plan" className="max-w-md rounded-xl border border-gold/20" />
      ) : (
        <p className="text-ink-soft">No plan on file.</p>
      )}

      <FulfilmentForm orderId={order.id} rules={rules} directionLabel={order.draft.directionLabel} />
    </div>
  );
}
