"use client";

import Link from "next/link";
import { BRAND } from "../../config/brand";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { LanguageToggle } from "./LanguageToggle";

export function Header() {
  const { t } = useLanguage();

  return (
    <header className="sticky top-0 z-40 border-b border-gold/20 bg-bg/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link href="/" className="font-display text-xl text-ink">
          {BRAND.name}
        </Link>
        <nav className="hidden items-center gap-6 text-[15px] text-ink-soft sm:flex">
          <a href="#how-it-works">{t("nav", "howItWorks")}</a>
          <a href="#pricing">{t("nav", "pricing")}</a>
          <a href="#faq">{t("nav", "faq")}</a>
        </nav>
        <LanguageToggle />
      </div>
    </header>
  );
}
