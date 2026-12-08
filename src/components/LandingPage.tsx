"use client";

import { useRouter } from "next/navigation";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { StickyCTA } from "@/components/StickyCTA";
import { Mandala } from "@/components/Mandala";
import { LandingSample3D } from "@/components/three/LandingSample3D";
import { PackageCard } from "@/components/PackageCard";
import { FAQAccordion } from "@/components/FAQAccordion";
import { LinkButton } from "@/components/Button";
import { LandingAnalytics } from "@/components/LandingAnalytics";
import { NotificationPrompt } from "@/components/NotificationPrompt";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { PACKAGES, type PackageKey } from "../../config/pricing";
import { BRAND } from "../../config/brand";

export type LandingMode = "home" | "rented" | "business" | "plot";

const HEADLINE: Record<LandingMode, { en: string; hi: string }> = {
  home: BRAND.tagline,
  rented: {
    en: "Know your rented home's Vastu score in 3 minutes — fix it without asking your landlord.",
    hi: "3 मिनट में जानें अपने किराए के घर का वास्तु स्कोर — मकान मालिक से पूछे बिना सुधार के साथ।",
  },
  business: {
    en: "Know your shop or office's Vastu score in 3 minutes — fixes that don't disrupt business.",
    hi: "3 मिनट में जानें अपनी दुकान या ऑफिस का वास्तु स्कोर — ऐसे सुधार जो व्यापार में बाधा न डालें।",
  },
  plot: {
    en: "Before you build, know your empty plot's Vastu score in 3 minutes.",
    hi: "निर्माण से पहले, 3 मिनट में अपने खाली प्लॉट का वास्तु स्कोर जानें।",
  },
};

const START_PATH: Record<LandingMode, string> = {
  home: "/start",
  rented: "/start?mode=rented",
  business: "/start?mode=business",
  plot: "/start?mode=plot",
};

export function LandingPage({ mode }: { mode: LandingMode }) {
  const { lang, t } = useLanguage();
  const router = useRouter();
  const startHref = START_PATH[mode];
  const businessMode = mode === "business" || mode === "plot";

  function selectPackage(key: PackageKey) {
    router.push(`${startHref}${startHref.includes("?") ? "&" : "?"}package=${key}`);
  }

  return (
    <div className="flex min-h-screen flex-col">
      <LandingAnalytics />
      <NotificationPrompt />
      <Header />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden px-4 pb-16 pt-12 text-center">
          <Mandala className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 opacity-60" size={520} />
          <div className="relative mx-auto flex max-w-xl flex-col items-center gap-6">
            <h1 className="font-display text-[32px] leading-tight text-ink sm:text-[40px]">
              {lang === "hi" ? HEADLINE[mode].hi : HEADLINE[mode].en}
            </h1>
            <LandingSample3D />
            <LinkButton href={startHref} className="text-lg">
              {t("hero", "ctaPrimary")}
            </LinkButton>
            <p className="text-sm text-ink-soft">{t("hero", "ctaSub")}</p>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="mx-auto max-w-3xl px-4 py-14">
          <h2 className="mb-8 text-center font-display text-3xl text-ink">{t("howItWorks", "title")}</h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            {(["step1", "step2", "step3"] as const).map((key, i) => (
              <div key={key} className="flex flex-col items-center gap-3 text-center">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-saffron font-display text-lg text-white">
                  {i + 1}
                </span>
                <p className="text-[15px] text-ink">{t("howItWorks", key)}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="mx-auto max-w-3xl px-4 py-14">
          <h2 className="mb-8 text-center font-display text-3xl text-ink">{t("pricing", "title")}</h2>
          {businessMode ? (
            <div className="mx-auto max-w-sm">
              <PackageCard
                labelEn={PACKAGES.business.labelEn}
                labelHi={PACKAGES.business.labelHi}
                pricePaise={PACKAGES.business.pricePaise}
                popular
                features={mode === "plot" ? PLOT_FEATURES : BUSINESS_FEATURES}
                onSelect={() => selectPackage("business")}
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              {(["home", "complete"] as const).map((key) => {
                const pkg = PACKAGES[key];
                return (
                  <PackageCard
                    key={key}
                    labelEn={pkg.labelEn}
                    labelHi={pkg.labelHi}
                    pricePaise={pkg.pricePaise}
                    popular={pkg.popular}
                    features={FEATURES_BY_PACKAGE[key]}
                    onSelect={() => selectPackage(key)}
                  />
                );
              })}
            </div>
          )}
          <p className="mt-6 text-center text-sm text-ink-soft">{t("pricing", "moneyBack")}</p>
        </section>

        {/* FAQ */}
        <section id="faq" className="mx-auto max-w-2xl px-4 py-14">
          <h2 className="mb-8 text-center font-display text-3xl text-ink">{t("faq", "title")}</h2>
          <FAQAccordion items={mode === "rented" ? RENTED_FAQ_ITEMS : FAQ_ITEMS} />
        </section>
      </main>

      <Footer />
      <StickyCTA href={startHref} />
    </div>
  );
}

const FEATURES_BY_PACKAGE: Record<"home" | "complete", { en: string; hi: string }[]> = {
  home: [
    { en: "Score, every issue explained", hi: "स्कोर, हर समस्या की व्याख्या" },
    { en: "Marked plan + web report & PDF", hi: "चिह्नित प्लान + वेब रिपोर्ट और पीडीएफ" },
    { en: "Free fixes (rearranging, colours)", hi: "मुफ़्त सुधार (पुनर्व्यवस्था, रंग)" },
  ],
  complete: [
    { en: "Everything in Home Report", hi: "होम रिपोर्ट की सभी सुविधाएं" },
    { en: "Shopping-list fixes under ₹5,000", hi: "₹5,000 से कम की शॉपिंग लिस्ट" },
    { en: "Room-by-room placement guide", hi: "कमरा-वार प्लेसमेंट गाइड" },
    { en: "Colour scheme + Hindi PDF", hi: "रंग योजना + हिंदी पीडीएफ" },
  ],
};

const BUSINESS_FEATURES = [
  { en: "Cash counter, owner's seat, stock, entrance rules", hi: "कैश काउंटर, मालिक की सीट, स्टॉक, प्रवेश द्वार के नियम" },
  { en: "Score, every issue explained + PDF", hi: "स्कोर, हर समस्या की व्याख्या + पीडीएफ" },
  { en: "Fixes that don't disrupt business", hi: "ऐसे सुधार जो व्यापार में बाधा न डालें" },
];

const PLOT_FEATURES = [
  { en: "Plot shape, road side and slope checked", hi: "प्लॉट का आकार, सड़क की दिशा और ढलान जांचा गया" },
  { en: "Ideal room positions before you build", hi: "निर्माण से पहले कमरों की आदर्श स्थिति" },
  { en: "Score, every issue explained + PDF", hi: "स्कोर, हर समस्या की व्याख्या + पीडीएफ" },
];

const FAQ_ITEMS = [
  {
    questionEn: "Is this based on real Vastu principles?",
    questionHi: "क्या यह वास्तविक वास्तु सिद्धांतों पर आधारित है?",
    answerEn: "Yes — traditional Vastu guidance, written in plain language. It's not a prediction of health, wealth or outcomes.",
    answerHi: "हां — पारंपरिक वास्तु मार्गदर्शन, सरल भाषा में। यह स्वास्थ्य, धन या परिणामों की भविष्यवाणी नहीं है।",
  },
  {
    questionEn: "Do I need to break any walls?",
    questionHi: "क्या मुझे कोई दीवार तोड़नी होगी?",
    answerEn: "No. Most fixes are free rearranging, colours or small objects. Structural fixes are always shown as a last resort with a safety note.",
    answerHi: "नहीं। ज़्यादातर सुधार मुफ़्त पुनर्व्यवस्था, रंग या छोटी चीज़ों से होते हैं। संरचनात्मक सुधार हमेशा अंतिम विकल्प के रूप में सुरक्षा नोट के साथ दिखाए जाते हैं।",
  },
  {
    questionEn: "What if I'm not happy with my report?",
    questionHi: "अगर मैं अपनी रिपोर्ट से संतुष्ट नहीं हूं तो?",
    answerEn: "7-day money-back if the plan can't be read or you're unhappy with the report.",
    answerHi: "यदि प्लान नहीं पढ़ा जा सकता या आप रिपोर्ट से संतुष्ट नहीं हैं तो 7 दिन में पैसा वापसी।",
  },
];

const RENTED_FAQ_ITEMS = [
  {
    questionEn: "Will this suggest breaking walls or construction?",
    questionHi: "क्या यह दीवार तोड़ने या निर्माण का सुझाव देगा?",
    answerEn: "No — in rented mode we only show fixes you can undo before moving out: rearranging, colours, small objects. Nothing that needs your landlord's permission.",
    answerHi: "नहीं — किराए के मोड में हम केवल वे सुधार दिखाते हैं जिन्हें आप घर खाली करने से पहले वापस बदल सकते हैं: पुनर्व्यवस्था, रंग, छोटी चीज़ें। मकान मालिक की अनुमति की ज़रूरत नहीं।",
  },
  ...FAQ_ITEMS,
];
