"use client";

import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { formatRupees } from "../../config/pricing";
import { Button } from "./Button";
import { Card } from "./Card";

export function PackageCard({
  labelEn,
  labelHi,
  pricePaise,
  popular,
  features,
  onSelect,
}: {
  labelEn: string;
  labelHi: string;
  pricePaise: number;
  popular?: boolean;
  features: { en: string; hi: string }[];
  onSelect: () => void;
}) {
  const { lang, t } = useLanguage();

  return (
    <Card className={`relative flex flex-col gap-4 p-6 ${popular ? "border-saffron/60 ring-2 ring-saffron/30" : ""}`}>
      {popular ? (
        <span className="absolute -top-3 left-6 rounded-full bg-saffron px-3 py-1 text-xs font-semibold text-white">
          {t("pricing", "mostPopular")}
        </span>
      ) : null}
      <h3 className="font-display text-2xl text-ink">{lang === "en" ? labelEn : labelHi}</h3>
      <p className="font-display text-4xl text-ink">{formatRupees(pricePaise)}</p>
      <ul className="flex flex-col gap-2 text-[15px] text-ink-soft">
        {features.map((f, i) => (
          <li key={i} className="flex items-start gap-2">
            <span className="mt-1 text-good" aria-hidden>●</span>
            <span>{lang === "en" ? f.en : f.hi}</span>
          </li>
        ))}
      </ul>
      <Button onClick={onSelect} variant={popular ? "primary" : "secondary"} className="mt-2 w-full">
        {t("pricing", "selectPackage")}
      </Button>
    </Card>
  );
}
