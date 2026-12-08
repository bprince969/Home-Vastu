"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Card } from "@/components/Card";
import { Button, LinkButton } from "@/components/Button";
import { DiyaReveal } from "@/components/DiyaReveal";
import { ReferralCard } from "@/components/ReferralCard";
import { trackEvent } from "@/lib/analytics/track";
import { openRazorpayCheckout } from "@/lib/payments/useRazorpayCheckout";
import { HOME_TO_COMPLETE_UPSELL_PAISE, formatRupees } from "../../../config/pricing";
import { BRAND } from "../../../config/brand";

function ThankYouInner() {
  const { lang } = useLanguage();
  const searchParams = useSearchParams();
  const orderId = searchParams.get("order");
  const [reportSlug, setReportSlug] = useState<string | null>(null);
  const [packageKey, setPackageKey] = useState<string | null>(null);
  const [referralCode, setReferralCode] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [upsellDone, setUpsellDone] = useState(false);
  const [upsellLoading, setUpsellLoading] = useState(false);

  useEffect(() => {
    if (!orderId) return;
    let cancelled = false;
    const poll = async () => {
      const res = await fetch(`/api/orders/${orderId}`).catch(() => null);
      if (!res || !res.ok || cancelled) return;
      const data = await res.json();
      setPackageKey(data.packageKey);
      if (data.reportSlug) setReportSlug(data.reportSlug);
      if (data.referralCode) setReferralCode(data.referralCode);
    };
    poll();
    const interval = setInterval(poll, 3000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [orderId]);

  async function acceptUpsell() {
    if (!orderId) return;
    setUpsellLoading(true);
    try {
      const res = await fetch(`/api/orders/${orderId}/upsell`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      trackEvent("upsell_accepted", { amountPaise: HOME_TO_COMPLETE_UPSELL_PAISE }, { orderId });

      if (data.devMode) {
        await fetch(`/api/orders/${orderId}/upsell/dev-mark-paid`, { method: "POST" });
        setUpsellDone(true);
        setUpsellLoading(false);
        return;
      }

      await openRazorpayCheckout({
        confirmUrl: `/api/orders/${orderId}/upsell/confirm`,
        razorpayOrderId: data.razorpayOrderId,
        amountPaise: data.amountPaise,
        keyId: data.keyId,
        name: BRAND.name,
        onSuccess: () => setUpsellDone(true),
        onDismiss: () => setUpsellLoading(false),
      });
    } catch {
      setUpsellLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="mx-auto flex max-w-xl flex-1 flex-col items-center justify-center gap-5 px-4 py-16 text-center">
        <Card className="flex w-full flex-col gap-4 p-8">
          {!reportSlug ? (
            <>
              <h1 className="font-display text-3xl text-ink">
                {lang === "hi" ? "धन्यवाद! पेमेंट मिल गया।" : "Thank you! Payment received."}
              </h1>
              <p className="text-ink-soft">
                {lang === "hi" ? "आपकी रिपोर्ट तैयार हो रही है…" : "Preparing your report…"}
              </p>
            </>
          ) : !revealed ? (
            <DiyaReveal onDone={() => setRevealed(true)} />
          ) : (
            <>
              <h1 className="font-display text-2xl text-ink">
                {lang === "hi" ? "आपकी रिपोर्ट तैयार है" : "Your report is ready"}
              </h1>
              <LinkButton href={`/r/${reportSlug}`}>{lang === "hi" ? "रिपोर्ट देखें" : "View your report"}</LinkButton>

              {packageKey === "home" && !upsellDone ? (
                <div className="mt-4 rounded-[var(--radius-md)] border border-saffron/40 bg-saffron/5 p-4 text-left">
                  <p className="mb-2 font-medium text-ink">
                    {lang === "hi"
                      ? `सिर्फ़ ${formatRupees(HOME_TO_COMPLETE_UPSELL_PAISE)} और देकर Complete में अपग्रेड करें`
                      : `Upgrade to Complete for just ${formatRupees(HOME_TO_COMPLETE_UPSELL_PAISE)} more`}
                  </p>
                  <p className="mb-3 text-sm text-ink-soft">
                    {lang === "hi"
                      ? "प्लेसमेंट गाइड, रंग योजना, हिंदी पीडीएफ और शॉपिंग लिस्ट पाएं।"
                      : "Get the placement guide, colour scheme, Hindi PDF and shopping list."}
                  </p>
                  <Button onClick={acceptUpsell} disabled={upsellLoading} className="w-full">
                    {upsellLoading ? "…" : lang === "hi" ? "अपग्रेड करें" : "Upgrade now"}
                  </Button>
                </div>
              ) : upsellDone ? (
                <p className="mt-2 text-sm text-good">
                  {lang === "hi" ? "अपग्रेड हो गया — रिपोर्ट में नए सेक्शन देखें।" : "Upgraded — refresh your report to see the new sections."}
                </p>
              ) : null}

              {referralCode ? (
                <div className="mt-4">
                  <ReferralCard code={referralCode} />
                </div>
              ) : null}
            </>
          )}
        </Card>
      </main>
      <Footer />
    </div>
  );
}

export default function ThankYouPage() {
  return (
    <Suspense>
      <ThankYouInner />
    </Suspense>
  );
}
