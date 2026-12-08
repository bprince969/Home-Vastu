"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { getEntitlements } from "@/lib/entitlements";
import type { PackageKey } from "../../config/pricing";
import { formatRupees, ADDONS } from "../../config/pricing";

/** Owner-only controls shown above the report: share card, family link, re-score. */
export function ReportOwnerActions({
  slug,
  packageKey,
  rescoreUsed,
}: {
  slug: string;
  packageKey: PackageKey;
  rescoreUsed: boolean;
}) {
  const { lang } = useLanguage();
  const router = useRouter();
  const entitlements = getEntitlements(packageKey);

  const [familyLink, setFamilyLink] = useState<string | null>(null);
  const [familyLoading, setFamilyLoading] = useState(false);
  const [shareCardUrl, setShareCardUrl] = useState<string | null>(null);
  const [shareCardLoading, setShareCardLoading] = useState(false);

  async function getFamilyLink() {
    setFamilyLoading(true);
    const res = await fetch(`/api/reports/${slug}/family-share`, { method: "POST" }).catch(() => null);
    setFamilyLoading(false);
    if (!res?.ok) return;
    const data = await res.json();
    setFamilyLink(`${window.location.origin}/f/${data.slug}`);
  }

  async function revokeFamilyLink() {
    await fetch(`/api/reports/${slug}/family-share`, { method: "DELETE" }).catch(() => {});
    setFamilyLink(null);
  }

  async function getShareCard() {
    setShareCardLoading(true);
    const res = await fetch(`/api/reports/${slug}/share-card`, { method: "POST" }).catch(() => null);
    setShareCardLoading(false);
    if (!res?.ok) return;
    const data = await res.json();
    setShareCardUrl(data.url);
  }

  function startRescore() {
    const free = entitlements.oneFreeRescore && !rescoreUsed;
    router.push(`/start?rescore=${slug}${free ? "" : "&rescorePaid=1"}`);
  }

  return (
    <div className="flex flex-col gap-3 rounded-[var(--radius-md)] border border-gold/30 bg-surface p-4">
      <div className="flex flex-wrap gap-2">
        <button onClick={getShareCard} disabled={shareCardLoading} className="rounded-full border border-gold/40 bg-bg px-4 py-2 text-sm font-medium">
          {shareCardLoading ? "…" : lang === "hi" ? "शेयर कार्ड बनाएं" : "Create share card"}
        </button>
        {familyLink ? (
          <button onClick={revokeFamilyLink} className="rounded-full border border-alert/40 bg-bg px-4 py-2 text-sm font-medium text-alert">
            {lang === "hi" ? "फैमिली लिंक हटाएं" : "Revoke family link"}
          </button>
        ) : (
          <button onClick={getFamilyLink} disabled={familyLoading} className="rounded-full border border-gold/40 bg-bg px-4 py-2 text-sm font-medium">
            {familyLoading ? "…" : lang === "hi" ? "परिवार के साथ साझा करें" : "Share with family"}
          </button>
        )}
        <button onClick={startRescore} className="rounded-full border border-gold/40 bg-bg px-4 py-2 text-sm font-medium">
          {entitlements.oneFreeRescore && !rescoreUsed
            ? lang === "hi"
              ? "फिर से स्कोर करें (मुफ़्त)"
              : "Re-score (free)"
            : lang === "hi"
              ? `फिर से स्कोर करें (${formatRupees(ADDONS.rescore.pricePaise)})`
              : `Re-score (${formatRupees(ADDONS.rescore.pricePaise)})`}
        </button>
      </div>

      {shareCardUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={shareCardUrl} alt="Share card" className="w-full max-w-xs self-center rounded-[var(--radius-sm)] border border-gold/30" />
      ) : null}

      {familyLink ? (
        <p className="text-sm text-ink-soft">
          {lang === "hi" ? "लिंक: " : "Link: "}
          <a href={familyLink} className="text-saffron underline">
            {familyLink}
          </a>
        </p>
      ) : null}
    </div>
  );
}
