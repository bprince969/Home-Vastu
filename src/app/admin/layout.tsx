import Link from "next/link";
import { LogoutButton } from "@/components/admin/LogoutButton";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#f6f3ee] text-ink">
      <header className="flex items-center justify-between border-b border-gold/20 bg-white px-6 py-3">
        <nav className="flex gap-5 text-sm font-medium">
          <Link href="/admin">Dashboard</Link>
          <Link href="/admin/orders">Orders</Link>
          <Link href="/admin/fulfilment">Fulfilment</Link>
          <Link href="/admin/brokers">Brokers</Link>
          <Link href="/admin/seasonal">Seasonal</Link>
          <Link href="/admin/push">Push</Link>
        </nav>
        <LogoutButton />
      </header>
      <main className="p-6">{children}</main>
    </div>
  );
}
