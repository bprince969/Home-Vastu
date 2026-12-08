"use client";

import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { LinkButton } from "@/components/Button";
import { LandingAnalytics } from "@/components/LandingAnalytics";
import { Mandala } from "@/components/Mandala";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { PACKAGES, formatRupees } from "../../../config/pricing";

/** §4 before-buy mode — upload 2–3 plans before booking a flat, compare them side by side. */
export default function ComparePage() {
  const { lang } = useLanguage();

  return (
    <div className="flex min-h-screen flex-col">
      <LandingAnalytics />
      <Header />
      <main className="flex-1">
        <section className="relative overflow-hidden px-4 pb-16 pt-12 text-center">
          <Mandala className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 opacity-60" size={520} />
          <div className="relative mx-auto flex max-w-xl flex-col items-center gap-6">
            <h1 className="font-display text-[32px] leading-tight text-ink sm:text-[40px]">
              {lang === "hi"
                ? "फ्लैट बुक करने से पहले, 2-3 प्लान का वास्तु स्कोर compare करें"
                : "Before you book a flat, compare 2–3 plans' Vastu scores side by side"}
            </h1>
            <p className="text-ink-soft">
              {lang === "hi"
                ? `${formatRupees(PACKAGES.complete.pricePaise)} में — सबसे अच्छा वास्तु वाला प्लान चुनें।`
                : `For ${formatRupees(PACKAGES.complete.pricePaise)} — see which option has the best Vastu.`}
            </p>
            <LinkButton href="/compare/build" className="text-lg">
              {lang === "hi" ? "प्लान compare करना शुरू करें" : "Start comparing plans"}
            </LinkButton>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
