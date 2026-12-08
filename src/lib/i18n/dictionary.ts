export type Lang = "en" | "hi";

export const dictionary = {
  nav: {
    howItWorks: { en: "How it works", hi: "कैसे काम करता है" },
    pricing: { en: "Pricing", hi: "कीमत" },
    faq: { en: "FAQs", hi: "सवाल-जवाब" },
    checkFree: { en: "Check your home free", hi: "अपना घर मुफ़्त जांचें" },
  },
  hero: {
    ctaPrimary: { en: "Check your home free", hi: "अपना घर मुफ़्त जांचें" },
    ctaSub: { en: "Takes about 3 minutes · No account needed", hi: "लगभग 3 मिनट · अकाउंट ज़रूरी नहीं" },
  },
  howItWorks: {
    title: { en: "How it works", hi: "यह कैसे काम करता है" },
    step1: { en: "Upload your floor plan", hi: "अपना फ्लोर प्लान अपलोड करें" },
    step2: { en: "Point to your main door's direction", hi: "अपने मुख्य दरवाज़े की दिशा बताएं" },
    step3: { en: "Get your score and easy fixes", hi: "अपना स्कोर और आसान सुधार पाएं" },
  },
  pricing: {
    title: { en: "Choose your report", hi: "अपनी रिपोर्ट चुनें" },
    mostPopular: { en: "Most popular", hi: "सबसे लोकप्रिय" },
    moneyBack: { en: "7-day money-back promise", hi: "7 दिन की पैसा वापसी का वादा" },
    selectPackage: { en: "Select", hi: "चुनें" },
  },
  faq: {
    title: { en: "Frequently asked questions", hi: "अक्सर पूछे जाने वाले सवाल" },
  },
  disclaimer: {
    short: {
      en: "Traditional Vastu guidance, not a medical, financial or legal prediction.",
      hi: "पारंपरिक वास्तु मार्गदर्शन — यह कोई चिकित्सा, वित्तीय या कानूनी भविष्यवाणी नहीं है।",
    },
  },
} as const;

type Dictionary = typeof dictionary;

export function t<Section extends keyof Dictionary, Key extends keyof Dictionary[Section]>(
  lang: Lang,
  section: Section,
  key: Key
): string {
  const entry = dictionary[section][key] as Record<Lang, string>;
  return entry[lang];
}
