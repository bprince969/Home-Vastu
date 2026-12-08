"use client";

import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { useState } from "react";

export function FAQAccordion({ items }: { items: { questionEn: string; questionHi: string; answerEn: string; answerHi: string }[] }) {
  const { lang } = useLanguage();
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="flex flex-col gap-3">
      {items.map((item, i) => {
        const isOpen = open === i;
        return (
          <div key={i} className="rounded-[var(--radius-sm)] border border-gold/30 bg-surface backdrop-blur-md">
            <button
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-[17px] font-medium text-ink"
              onClick={() => setOpen(isOpen ? null : i)}
              aria-expanded={isOpen}
            >
              <span>{lang === "en" ? item.questionEn : item.questionHi}</span>
              <span className="text-gold" aria-hidden>{isOpen ? "−" : "+"}</span>
            </button>
            {isOpen ? (
              <p className="px-5 pb-4 text-[15px] text-ink-soft">{lang === "en" ? item.answerEn : item.answerHi}</p>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
