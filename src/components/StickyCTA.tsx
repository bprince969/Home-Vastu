"use client";

import { LinkButton } from "./Button";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

export function StickyCTA({ href }: { href: string }) {
  const { t } = useLanguage();

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-gold/20 bg-bg/95 p-3 backdrop-blur-md sm:hidden">
      <LinkButton href={href} className="w-full">
        {t("hero", "ctaPrimary")}
      </LinkButton>
    </div>
  );
}
