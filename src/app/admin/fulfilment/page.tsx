import Link from "next/link";
import { prisma } from "@/lib/prisma";

export const instant = false;

export default async function FulfilmentQueuePage() {
  const tasks = await prisma.manualFulfilmentTask.findMany({
    where: { status: { in: ["pending", "in_progress"] } },
    orderBy: { createdAt: "asc" },
    include: { order: true },
  });

  return (
    <div className="rounded-2xl border border-gold/20 bg-white p-6">
      <h1 className="mb-4 text-lg font-semibold">Manual fulfilment queue ({tasks.length})</h1>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-ink-soft">
            <th className="py-2">Paid at</th>
            <th className="py-2">Buyer</th>
            <th className="py-2">Package</th>
            <th className="py-2"></th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => (
            <tr key={task.id} className="border-t border-gold/10">
              <td className="py-2">{task.order.updatedAt.toLocaleString("en-IN")}</td>
              <td className="py-2">{task.order.buyerName ?? task.order.buyerPhone ?? task.order.buyerEmail}</td>
              <td className="py-2 capitalize">{task.order.packageKey}</td>
              <td className="py-2">
                <Link className="text-saffron underline" href={`/admin/fulfilment/${task.orderId}`}>
                  Build report
                </Link>
              </td>
            </tr>
          ))}
          {tasks.length === 0 ? (
            <tr>
              <td colSpan={4} className="py-6 text-center text-ink-soft">
                Nothing pending.
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  );
}
