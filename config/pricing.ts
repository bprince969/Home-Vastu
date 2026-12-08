// All prices in paise (Razorpay's unit). Change only with sign-off — pricing
// is a MUST-ask item per the product brief.

export const PACKAGES = {
  home: {
    key: "home",
    labelEn: "Home Report",
    labelHi: "होम रिपोर्ट",
    pricePaise: 39900, // ₹399
    popular: false,
  },
  complete: {
    key: "complete",
    labelEn: "Complete",
    labelHi: "कम्प्लीट",
    pricePaise: 59900, // ₹599
    popular: true,
  },
  business: {
    key: "business",
    labelEn: "Business / Plot",
    labelHi: "बिज़नेस / प्लॉट",
    pricePaise: 79900, // ₹799
    popular: false,
  },
} as const;

export type PackageKey = keyof typeof PACKAGES;

// Upsell: Home Report buyer upgrades to Complete by paying the difference.
export const HOME_TO_COMPLETE_UPSELL_PAISE =
  PACKAGES.complete.pricePaise - PACKAGES.home.pricePaise; // ₹200

// Add-ons, sold only to existing Home Report buyers, one at a time.
export const ADDONS = {
  comparePlans: { key: "comparePlans", labelEn: "Compare 2–3 plans", labelHi: "2–3 प्लान compare करें", pricePaise: 14900 },
  placementGuide: { key: "placementGuide", labelEn: "Room-by-room placement guide", labelHi: "कमरा-वार प्लेसमेंट गाइड", pricePaise: 9900 },
  colourScheme: { key: "colourScheme", labelEn: "Colour scheme for each room", labelHi: "हर कमरे के लिए रंग योजना", pricePaise: 9900 },
  hindiPdf: { key: "hindiPdf", labelEn: "Hindi PDF", labelHi: "हिंदी पीडीएफ", pricePaise: 9900 },
  rescore: { key: "rescore", labelEn: "Re-score after fixes", labelHi: "सुधार के बाद फिर से स्कोर", pricePaise: 9900 },
} as const;

export type AddonKey = keyof typeof ADDONS;

// Exit-intent / recovery-only downsell. Never shown on the main pricing table.
export const SINGLE_ROOM_CHECK_PAISE = 14900; // ₹149

// Auto-applied for a returning buyer moving to a new home.
export const RETURNING_BUYER_DISCOUNT_PERCENT = 30;

// §12 — "Give ₹50 off, get ₹50 back": the discount a referral code gives the
// new buyer, and the credit the referrer earns toward their own next order.
export const REFERRAL_CREDIT_PAISE = 5000;

export function formatRupees(paise: number): string {
  return `₹${Math.round(paise / 100).toLocaleString("en-IN")}`;
}
