import { prisma } from "@/lib/prisma";
import { formatRupees } from "../../../../config/pricing";

export const instant = false;

export default async function AdminOrdersPage() {
  const orders = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { report: true },
  });

  return (
    <div className="rounded-2xl border border-gold/20 bg-white p-6">
      <h1 className="mb-4 text-lg font-semibold">Orders</h1>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-ink-soft">
            <th className="py-2">Created</th>
            <th className="py-2">Buyer</th>
            <th className="py-2">Package</th>
            <th className="py-2">Amount</th>
            <th className="py-2">Status</th>
            <th className="py-2">Report</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id} className="border-t border-gold/10">
              <td className="py-2">{o.createdAt.toLocaleString("en-IN")}</td>
              <td className="py-2">
                {o.buyerName ?? "—"}
                <br />
                <span className="text-xs text-ink-soft">{o.buyerPhone ?? o.buyerEmail}</span>
              </td>
              <td className="py-2 capitalize">{o.packageKey}</td>
              <td className="py-2">{formatRupees(o.amountPaise)}</td>
              <td className="py-2">
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    o.status === "paid" ? "bg-good/15 text-good" : o.status === "failed" ? "bg-alert/15 text-alert" : "bg-warn/15 text-warn"
                  }`}
                >
                  {o.status}
                </span>
              </td>
              <td className="py-2">
                {o.report ? (
                  <a className="text-saffron underline" href={`/r/${o.report.slug}`}>
                    View
                  </a>
                ) : (
                  "—"
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
