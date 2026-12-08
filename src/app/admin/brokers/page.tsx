import { prisma } from "@/lib/prisma";
import { BrokerAdminPanel } from "@/components/admin/BrokerAdminPanel";

export const instant = false;

export default async function AdminBrokersPage() {
  const brokers = await prisma.brokerAccount.findMany({ orderBy: { createdAt: "desc" } });
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  return (
    <div className="rounded-2xl border border-gold/20 bg-white p-6">
      <h1 className="mb-4 text-lg font-semibold">Brokers / builders</h1>
      <p className="mb-4 text-sm text-ink-soft">
        ~₹999/month plan — billing is manual for now: charge the broker offline, then add credits here. See memory for why.
      </p>
      <BrokerAdminPanel
        brokers={brokers.map((b) => ({
          id: b.id,
          companyName: b.companyName,
          brandName: b.brandName,
          contactEmail: b.contactEmail,
          creditBalance: b.creditBalance,
          dashboardUrl: `${siteUrl}/broker?token=${b.token}`,
        }))}
      />
    </div>
  );
}
