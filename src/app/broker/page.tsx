"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Card } from "@/components/Card";
import { LinkButton } from "@/components/Button";

type BrokerData = {
  companyName: string;
  brandName: string;
  creditBalance: number;
  orders: { id: string; status: string; createdAt: string; reportSlug: string | null }[];
};

function BrokerDashboardInner() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [data, setData] = useState<BrokerData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    fetch(`/api/broker/${token}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(res)))
      .then(setData)
      .catch(() => setError("Could not load your account — check your link."));
  }, [token]);

  if (!token) {
    return <p className="p-10 text-center text-ink-soft">This page needs a broker link with a token.</p>;
  }
  if (error) return <p className="p-10 text-center text-alert">{error}</p>;
  if (!data) return <p className="p-10 text-center text-ink-soft">Loading…</p>;

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="mx-auto flex max-w-2xl flex-1 flex-col gap-6 px-4 py-10">
        <h1 className="font-display text-2xl text-ink">{data.companyName}</h1>
        <Card className="flex items-center justify-between p-5">
          <span className="text-ink-soft">Credits remaining</span>
          <span className="font-display text-3xl text-ink">{data.creditBalance}</span>
        </Card>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <LinkButton href={`/start?broker=${token}&mode=home`}>New home report</LinkButton>
          <LinkButton href={`/start?broker=${token}&mode=business`} variant="secondary">
            New business/plot report
          </LinkButton>
        </div>

        <Card className="p-5">
          <h2 className="mb-3 font-display text-lg text-ink">Reports generated</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-ink-soft">
                <th className="py-2">Date</th>
                <th className="py-2">Status</th>
                <th className="py-2"></th>
              </tr>
            </thead>
            <tbody>
              {data.orders.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-6 text-center text-ink-soft">
                    No reports yet.
                  </td>
                </tr>
              ) : (
                data.orders.map((o) => (
                  <tr key={o.id} className="border-t border-gold/10">
                    <td className="py-2">{new Date(o.createdAt).toLocaleDateString("en-IN")}</td>
                    <td className="py-2 capitalize">{o.status}</td>
                    <td className="py-2">
                      {o.reportSlug ? (
                        <a href={`/r/${o.reportSlug}`} className="text-saffron underline">
                          View
                        </a>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </Card>
      </main>
      <Footer />
    </div>
  );
}

export default function BrokerDashboardPage() {
  return (
    <Suspense>
      <BrokerDashboardInner />
    </Suspense>
  );
}
