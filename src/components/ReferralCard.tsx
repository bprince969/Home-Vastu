"use client";

import { useState } from "react";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { formatRupees, REFERRAL_CREDIT_PAISE } from "../../config/pricing";
import { BRAND } from "../../config/brand";

/** §12 — "Give ₹50 off, get ₹50 back", shown once a buyer has a code to share. */
export function ReferralCard({ code }: { code: string }) {
  const { lang } = useLanguage();
  const [copied, setCopied] = useState(false);
  const link = typeof window !== "undefined" ? `${window.location.origin}/?ref=${code}` : "";

  async function share() {
    const text =
      lang === "hi"
        ? `${BRAND.name} पर अपने घर का वास्तु स्कोर चेक करें — मेरे कोड से ${formatRupees(REFERRAL_CREDIT_PAISE)} की छूट पाएं: ${link}`
        : `Check your home's Vastu score on ${BRAND.name} — use my code for ${formatRupees(REFERRAL_CREDIT_PAISE)} off: ${link}`;

    if (navigator.share) {
      await navigator.share({ text }).catch(() => {});
      return;
    }
    await navigator.clipboard.writeText(text).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="rounded-[var(--radius-md)] border border-gold/40 bg-surface p-4 text-left">
      <p className="mb-1 font-medium text-ink">
        {lang === "hi"
          ? `दोस्तों को ${formatRupees(REFERRAL_CREDIT_PAISE)} छूट दें, ${formatRupees(REFERRAL_CREDIT_PAISE)} वापस पाएं`
          : `Give ₹50 off, get ₹50 back`}
      </p>
      <p className="mb-3 text-sm text-ink-soft">
        {lang === "hi" ? `आपका कोड: ${code}` : `Your code: ${code}`}
      </p>
      <button onClick={share} className="rounded-full border border-gold/40 bg-bg px-4 py-2 text-sm font-medium">
        {copied ? (lang === "hi" ? "कॉपी हो गया!" : "Copied!") : lang === "hi" ? "दोस्तों के साथ साझा करें" : "Share with friends"}
      </button>
    </div>
  );
}
