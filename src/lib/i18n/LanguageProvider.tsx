"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { dictionary, type Lang } from "./dictionary";

type Ctx = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: <Section extends keyof typeof dictionary>(section: Section, key: keyof (typeof dictionary)[Section]) => string;
};

const LanguageContext = createContext<Ctx | null>(null);

export function LanguageProvider({
  initialLang,
  children,
}: {
  initialLang: Lang;
  children: React.ReactNode;
}) {
  const [lang, setLangState] = useState<Lang>(initialLang);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    document.cookie = `lang=${next}; path=/; max-age=${60 * 60 * 24 * 365}`;
  }, []);

  const translate = useCallback(
    <Section extends keyof typeof dictionary>(section: Section, key: keyof (typeof dictionary)[Section]) => {
      const entry = dictionary[section][key] as Record<Lang, string>;
      return entry[lang];
    },
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLang, t: translate }}>{children}</LanguageContext.Provider>
  );
}

export function useLanguage(): Ctx {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
}
