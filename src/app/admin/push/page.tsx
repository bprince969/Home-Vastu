import { prisma } from "@/lib/prisma";
import { isPushSendConfigured } from "@/lib/firebase/admin";
import { PushBroadcastForm } from "@/components/admin/PushBroadcastForm";

export const instant = false;

export default async function AdminPushPage() {
  const activeCount = await prisma.pushSubscription.count({ where: { disabledAt: null } });

  return (
    <div className="rounded-2xl border border-gold/20 bg-white p-6">
      <h1 className="mb-2 text-lg font-semibold">Chrome push notifications</h1>
      <p className="mb-4 text-sm text-ink-soft">
        Every visitor who granted notification permission on the landing page (asked once, 10 seconds in) is listed
        here. Broadcasts go to all of them at once — there&apos;s no per-visitor targeting yet.
      </p>
      <PushBroadcastForm activeCount={activeCount} configured={isPushSendConfigured()} />
    </div>
  );
}
