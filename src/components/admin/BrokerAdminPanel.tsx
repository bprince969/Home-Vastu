"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Broker = {
  id: string;
  companyName: string;
  brandName: string;
  contactEmail: string;
  creditBalance: number;
  dashboardUrl: string;
};

export function BrokerAdminPanel({ brokers }: { brokers: Broker[] }) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [companyName, setCompanyName] = useState("");
  const [brandName, setBrandName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [initialCredits, setInitialCredits] = useState(10);

  async function createBroker(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    await fetch("/api/admin/brokers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ companyName, brandName, contactEmail, initialCredits }),
    }).catch(() => {});
    setCreating(false);
    setCompanyName("");
    setBrandName("");
    setContactEmail("");
    router.refresh();
  }

  async function addCredits(brokerId: string) {
    const amount = window.prompt("How many credits to add? (negative to remove)");
    if (!amount) return;
    const delta = Number(amount);
    if (!Number.isFinite(delta)) return;
    await fetch(`/api/admin/brokers/${brokerId}/credits`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ delta }),
    }).catch(() => {});
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={createBroker} className="grid grid-cols-1 gap-3 rounded-xl border border-gold/20 p-4 sm:grid-cols-2">
        <input required placeholder="Company name" value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="rounded-lg border border-gold/30 px-3 py-2" />
        <input required placeholder="Brand name shown on their reports" value={brandName} onChange={(e) => setBrandName(e.target.value)} className="rounded-lg border border-gold/30 px-3 py-2" />
        <input required type="email" placeholder="Contact email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} className="rounded-lg border border-gold/30 px-3 py-2" />
        <input
          type="number"
          min={0}
          placeholder="Initial credits"
          value={initialCredits}
          onChange={(e) => setInitialCredits(Number(e.target.value))}
          className="rounded-lg border border-gold/30 px-3 py-2"
        />
        <button disabled={creating} className="rounded-lg bg-saffron px-4 py-2 font-medium text-white sm:col-span-2">
          {creating ? "Creating…" : "Create broker account"}
        </button>
      </form>

      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-ink-soft">
            <th className="py-2">Company</th>
            <th className="py-2">Brand</th>
            <th className="py-2">Credits</th>
            <th className="py-2">Dashboard link</th>
            <th className="py-2"></th>
          </tr>
        </thead>
        <tbody>
          {brokers.map((b) => (
            <tr key={b.id} className="border-t border-gold/10">
              <td className="py-2">{b.companyName}</td>
              <td className="py-2">{b.brandName}</td>
              <td className="py-2">{b.creditBalance}</td>
              <td className="max-w-xs truncate py-2">
                <a href={b.dashboardUrl} className="text-saffron underline">
                  {b.dashboardUrl}
                </a>
              </td>
              <td className="py-2">
                <button onClick={() => addCredits(b.id)} className="rounded-full border border-gold/40 px-3 py-1 text-xs font-medium">
                  Add credits
                </button>
              </td>
            </tr>
          ))}
          {brokers.length === 0 ? (
            <tr>
              <td colSpan={5} className="py-6 text-center text-ink-soft">
                No brokers yet.
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  );
}
