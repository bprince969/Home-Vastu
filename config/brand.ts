// Single source of truth for the brand name. Change this constant (and the
// logo in /public) to rebrand the whole app — nothing else should hardcode
// the name.
export const BRAND = {
  name: "Vastu Score",
  tagline: {
    en: "Know your home's Vastu score in 3 minutes — and fix it without breaking a wall.",
    hi: "3 मिनट में जानें अपने घर का वास्तु स्कोर — बिना दीवार तोड़े सुधार के साथ।",
  },
  supportEmail: "support@example.com",
} as const;
