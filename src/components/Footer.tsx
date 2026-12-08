"use client";

import { BRAND } from "../../config/brand";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="border-t border-gold/20 px-4 py-10 text-center text-sm text-ink-soft">
      <p>{t("disclaimer", "short")}</p>
      <p className="mt-2">
        © {new Date().getFullYear()} {BRAND.name} · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a>
      </p>
    </footer>
  );
}
