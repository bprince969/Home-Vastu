import type { Fix, RuleSeverity } from "./types";
import type { RuleCondition } from "./condition-schema";
import type { RuleRow } from "./engine";
import { ZONES_8 } from "./geometry";

export type PlaceholderRule = {
  element: string;
  severity: RuleSeverity;
  points: number;
  roomWeight: number;
  condition: RuleCondition | null;
  explanationEn: string;
  explanationHi: string;
  fixes: Fix[];
};

const ALL_ZONES = ZONES_8 as unknown as string[];
const except = (zones: string[]) => ALL_ZONES.filter((z) => !zones.includes(z)) as never[];

// PLACEHOLDER CONTENT — not reviewed by a Vastu consultant yet. Replace
// wholesale once real, reviewed rule content is provided (see §8.1/§8.3 of
// the brief). isPlaceholder stays true on the seeded rows until a human
// sets reviewedBy.
//
// `condition` drives the Phase 2 automated engine (src/lib/vastu/engine.ts).
// A rule with `condition: null` stays admin-only (manual fulfilment), same
// as Phase 1 — used here for `stove`, whose real check (facing relative to
// the main door) isn't modelled by the zone-based condition schema yet.
//
// Shared by prisma/seed.ts (writes these to the DB) and the engine test
// fixtures (src/lib/vastu/engine.fixtures.test.ts), so both always agree.
export const PLACEHOLDER_RULES: PlaceholderRule[] = [
  {
    element: "kitchen",
    severity: "major",
    points: 10,
    roomWeight: 1.5,
    condition: { kind: "room", roomType: "kitchen", zonesAny: except(["SE"]), minOverlap: 0.4 },
    explanationEn: "Traditionally the kitchen sits in the South-East, the zone of fire. A kitchen elsewhere is a common and fixable finding.",
    explanationHi: "परंपरागत रूप से रसोई दक्षिण-पूर्व में होनी चाहिए, जो अग्नि का क्षेत्र है। यह एक सामान्य और सुधार योग्य स्थिति है।",
    fixes: [
      { id: "kitchen-f1", level: 1, textEn: "Place the gas stove so the cook faces east while cooking.", textHi: "गैस स्टोव को ऐसे रखें कि पकाते समय मुख पूर्व की ओर हो।", renterSafe: true, restorePercent: 0.3 },
      { id: "kitchen-f2", level: 2, textEn: "Add a small copper or terracotta accent in the South-East corner.", textHi: "दक्षिण-पूर्व कोने में तांबे या टेराकोटा की सजावट रखें।", renterSafe: true, costRange: "Under ₹500", restorePercent: 0.15 },
      { id: "kitchen-f3", level: 4, textEn: "Relocate the kitchen to the South-East during a renovation.", textHi: "नवीनीकरण के दौरान रसोई को दक्षिण-पूर्व में स्थानांतरित करें।", renterSafe: false, safetyNote: "Involves plumbing and gas lines — use a licensed contractor.", restorePercent: 1 },
    ],
  },
  {
    element: "stove",
    severity: "moderate",
    points: 6,
    roomWeight: 1.2,
    condition: null, // needs a facing/relative-position check, not just a zone — stays admin-only for now
    explanationEn: "The stove facing the main door, or placed directly under a window, is considered to let the cooking fire's energy escape.",
    explanationHi: "मुख्य दरवाज़े के सामने या खिड़की के नीचे स्टोव रखना अग्नि ऊर्जा के बिखरने जैसा माना जाता है।",
    fixes: [
      { id: "stove-f1", level: 1, textEn: "Shift the stove a few inches so it's not in direct line with the door.", textHi: "स्टोव को कुछ इंच खिसकाएं ताकि वह दरवाज़े की सीधी रेखा में न हो।", renterSafe: true, restorePercent: 0.6 },
      { id: "stove-f2", level: 2, textEn: "Hang a small curtain or screen between the stove and the opening.", textHi: "स्टोव और खिड़की/दरवाज़े के बीच एक छोटा पर्दा लगाएं।", renterSafe: true, costRange: "Under ₹500", restorePercent: 0.4 },
    ],
  },
  {
    element: "main_door",
    severity: "major",
    points: 12,
    roomWeight: 1.6,
    condition: { kind: "point", source: "main_door", zonesAny: except(["N", "E", "NE"]) },
    explanationEn: "The main door is considered the home's main point of energy entry; a North, East or North-East facing door is traditionally favoured.",
    explanationHi: "मुख्य दरवाज़ा घर में ऊर्जा के प्रवेश का मुख्य बिंदु माना जाता है; उत्तर, पूर्व या उत्तर-पूर्व मुखी दरवाज़ा परंपरागत रूप से शुभ माना जाता है।",
    fixes: [
      { id: "door-f1", level: 1, textEn: "Keep the entrance well lit and free of clutter.", textHi: "प्रवेश द्वार को रोशन और साफ़-सुथरा रखें।", renterSafe: true, restorePercent: 0.2 },
      { id: "door-f2", level: 2, textEn: "Place a small brass bell or auspicious symbol above the door.", textHi: "दरवाज़े के ऊपर एक छोटी पीतल की घंटी या शुभ चिन्ह लगाएं।", renterSafe: true, costRange: "Under ₹500", restorePercent: 0.15 },
      { id: "door-f3", level: 4, textEn: "Relocate the main door during a renovation.", textHi: "नवीनीकरण के दौरान मुख्य दरवाज़ा स्थानांतरित करें।", renterSafe: false, safetyNote: "Structural work — use a licensed contractor.", restorePercent: 0.9 },
    ],
  },
  {
    element: "master_bedroom",
    severity: "moderate",
    points: 7,
    roomWeight: 1.3,
    condition: { kind: "room", roomType: "master_bedroom", zonesAny: except(["SW"]), minOverlap: 0.4 },
    explanationEn: "The master bedroom is traditionally placed in the South-West, the zone associated with stability.",
    explanationHi: "मास्टर बेडरूम परंपरागत रूप से दक्षिण-पश्चिम में होना चाहिए, जो स्थिरता का क्षेत्र माना जाता है।",
    fixes: [
      { id: "mbr-f1", level: 1, textEn: "Sleep with your head toward the South or East while in this room.", textHi: "इस कमरे में सोते समय सिर दक्षिण या पूर्व की ओर रखें।", renterSafe: true, restorePercent: 0.4 },
      { id: "mbr-f2", level: 2, textEn: "Use warm, grounding colours (terracotta, deep beige) in this room.", textHi: "इस कमरे में गर्म, स्थिर रंग (टेराकोटा, गहरा बेज) इस्तेमाल करें।", renterSafe: true, costRange: "Under ₹5,000", restorePercent: 0.3 },
    ],
  },
  {
    element: "toilet",
    severity: "major",
    points: 9,
    roomWeight: 1.1,
    condition: { kind: "room", roomType: "toilet", zonesAny: ["NE"], minOverlap: 0.3 },
    explanationEn: "A toilet in the North-East, the zone traditionally kept light and open, is a common finding worth addressing.",
    explanationHi: "उत्तर-पूर्व में शौचालय होना, जो परंपरागत रूप से हल्का और खुला रखा जाता है, एक सामान्य स्थिति है जिस पर ध्यान देना चाहिए।",
    fixes: [
      { id: "toilet-f1", level: 1, textEn: "Keep the toilet door closed and the exhaust fan on when not in use.", textHi: "उपयोग न होने पर शौचालय का दरवाज़ा बंद रखें और एग्ज़ॉस्ट फैन चलाएं।", renterSafe: true, restorePercent: 0.25 },
      { id: "toilet-f2", level: 2, textEn: "Place sea salt in a bowl inside the toilet, changing it weekly.", textHi: "शौचालय में एक कटोरी समुद्री नमक रखें और साप्ताहिक बदलें।", renterSafe: true, costRange: "Under ₹500", restorePercent: 0.15 },
    ],
  },
  {
    element: "puja",
    severity: "minor",
    points: 4,
    roomWeight: 1,
    condition: { kind: "room", roomType: "puja", zonesAny: except(["NE"]), minOverlap: 0.4 },
    explanationEn: "The puja (prayer) corner is traditionally placed in the North-East for morning light.",
    explanationHi: "पूजा स्थान परंपरागत रूप से सुबह की रोशनी के लिए उत्तर-पूर्व में रखा जाता है।",
    fixes: [
      { id: "puja-f1", level: 1, textEn: "Face East or North while praying, regardless of the room's exact position.", textHi: "कमरे की सटीक स्थिति चाहे कुछ भी हो, पूजा करते समय पूर्व या उत्तर की ओर मुख करें।", renterSafe: true, restorePercent: 0.5 },
    ],
  },
  {
    element: "staircase",
    severity: "moderate",
    points: 5,
    roomWeight: 1,
    condition: { kind: "room", roomType: "staircase", zonesAny: ["NE"], minOverlap: 0.3 },
    explanationEn: "An internal staircase rising from the North-East is traditionally considered less favourable than one in the South or West.",
    explanationHi: "उत्तर-पूर्व से शुरू होने वाली सीढ़ी को दक्षिण या पश्चिम की सीढ़ी से कम शुभ माना जाता है।",
    fixes: [
      { id: "stairs-f1", level: 1, textEn: "Keep the area under the staircase well lit, not used for heavy storage.", textHi: "सीढ़ी के नीचे की जगह रोशन रखें, भारी सामान के भंडारण के लिए उपयोग न करें।", renterSafe: true, restorePercent: 0.3 },
    ],
  },
  {
    element: "centre",
    severity: "major",
    points: 8,
    roomWeight: 1.4,
    condition: { kind: "centre", roomTypesAny: ["toilet", "staircase", "store"], minOverlap: 0.15 },
    explanationEn: "The Brahmasthan, the home's centre, is traditionally kept open and light — a toilet, staircase or heavy structure here is a common finding.",
    explanationHi: "ब्रह्मस्थान, घर का केंद्र, परंपरागत रूप से खुला और हल्का रखा जाता है — यहां शौचालय, सीढ़ी या भारी संरचना एक सामान्य स्थिति है।",
    fixes: [
      { id: "centre-f1", level: 1, textEn: "Keep the centre of the home free of heavy furniture where possible.", textHi: "जहां संभव हो घर के केंद्र को भारी फर्नीचर से मुक्त रखें।", renterSafe: true, restorePercent: 0.3 },
      { id: "centre-f2", level: 2, textEn: "Keep this area well lit, and avoid using it purely for storage.", textHi: "इस क्षेत्र को रोशन रखें, और इसे केवल भंडारण के लिए उपयोग न करें।", renterSafe: true, costRange: "Under ₹500", restorePercent: 0.2 },
    ],
  },
  {
    element: "balcony",
    severity: "minor",
    points: 3,
    roomWeight: 0.8,
    condition: { kind: "room", roomType: "balcony", zonesAny: except(["N", "E", "NE"]), minOverlap: 0.4 },
    explanationEn: "A balcony or open area in the North or East is traditionally favoured for light and air.",
    explanationHi: "उत्तर या पूर्व में बालकनी या खुला क्षेत्र प्रकाश और वायु के लिए परंपरागत रूप से शुभ माना जाता है।",
    fixes: [
      { id: "balcony-f1", level: 1, textEn: "Keep this balcony uncluttered and avoid heavy storage here.", textHi: "इस बालकनी को साफ़-सुथरा रखें और भारी सामान का भंडारण न करें।", renterSafe: true, restorePercent: 0.5 },
    ],
  },
  {
    element: "corner_cut",
    severity: "moderate",
    points: 6,
    roomWeight: 1,
    condition: { kind: "corner", corner: "NE", issueKind: "missing" },
    explanationEn: "The North-East corner is missing or cut short. This zone is traditionally kept light and complete.",
    explanationHi: "उत्तर-पूर्व कोना कटा हुआ या अधूरा है। इस क्षेत्र को परंपरागत रूप से हल्का और पूर्ण रखा जाता है।",
    fixes: [
      { id: "corner-ne-f1", level: 2, textEn: "Place a mirror on the inner wall of the cut corner to visually complete the shape.", textHi: "कटे कोने की भीतरी दीवार पर एक शीशा लगाएं ताकि आकार पूर्ण दिखे।", renterSafe: true, costRange: "Under ₹500", restorePercent: 0.3 },
    ],
  },
  {
    element: "corner_cut",
    severity: "moderate",
    points: 6,
    roomWeight: 1,
    condition: { kind: "corner", corner: "SW", issueKind: "missing" },
    explanationEn: "The South-West corner is missing or cut short. This zone is traditionally kept heaviest and most complete, for stability.",
    explanationHi: "दक्षिण-पश्चिम कोना कटा हुआ या अधूरा है। स्थिरता के लिए इस क्षेत्र को परंपरागत रूप से सबसे भारी और पूर्ण रखा जाता है।",
    fixes: [
      { id: "corner-sw-f1", level: 2, textEn: "Place a heavy, grounded object (a large plant, a solid cabinet) in this corner.", textHi: "इस कोने में एक भारी, स्थिर वस्तु (बड़ा पौधा, मजबूत अलमारी) रखें।", renterSafe: true, costRange: "Under ₹5,000", restorePercent: 0.3 },
    ],
  },
  {
    element: "corner_extension",
    severity: "minor",
    points: 3,
    roomWeight: 0.8,
    condition: { kind: "corner", corner: "SE", issueKind: "extended" },
    explanationEn: "The South-East corner extends further out than the walls either side of it — traditionally linked to excess fire energy.",
    explanationHi: "दक्षिण-पूर्व कोना दोनों ओर की दीवारों से अधिक बाहर निकला हुआ है — परंपरागत रूप से अधिक अग्नि ऊर्जा से जुड़ा माना जाता है।",
    fixes: [
      { id: "corner-se-ext-f1", level: 1, textEn: "Keep this extended area uncluttered and well ventilated.", textHi: "इस विस्तारित क्षेत्र को साफ़-सुथरा और हवादार रखें।", renterSafe: true, restorePercent: 0.4 },
    ],
  },

  // ---- User-supplied additional rules (2026-12-07), 40 pasted rules reduced to 33 ----
  // Skipped as pure double-counting (each is a strict subset of, or an exact
  // duplicate of, a rule already above — it could never fire without that
  // rule also firing): kitchen in NE, kitchen in SW, master bedroom in NE,
  // pooja in SW, staircase in NE. "Store room in NE" and "heavy storage in
  // NE" were merged into one rule (`store` below) since both map to the
  // same `store` roomType in the same zone.
  // Skipped as self-contradictory: "staircase in South-West" — the
  // staircase rule ABOVE already documents South/West as the *favoured*
  // zone for a staircase (vs. North-East), so a separate rule marking
  // South-West as a problem would directly contradict it in the same report.
  // Admin-only (`condition: null`) below: the plan/draft data model has no
  // field yet for stove/bed facing direction, mirror position, ceiling
  // beams, door-vs-bed sightlines, multi-floor room stacking, door/window
  // counts per wall, or a floor-slope reading outside plot mode — so these
  // can't be evaluated automatically. They stay admin-only, same pattern as
  // the original "stove facing" rule above, until that data is captured.
  {
    element: "children_bedroom",
    severity: "moderate",
    points: 6,
    roomWeight: 1.1,
    condition: { kind: "room", roomType: "children_bedroom", zonesAny: ["SW"], minOverlap: 0.4 },
    explanationEn: "The children's bedroom is traditionally placed away from the South-West, which is better reserved for the head of the household.",
    explanationHi: "बच्चों का बेडरूम परंपरागत रूप से दक्षिण-पश्चिम से दूर रखा जाता है, जो घर के मुख्य व्यक्ति के लिए अधिक उपयुक्त माना जाता है।",
    fixes: [
      { id: "child-bed-f1", level: 1, textEn: "Have children sleep with their head toward the South or East in this room.", textHi: "इस कमरे में बच्चों को सोते समय सिर दक्षिण या पूर्व की ओर रखने दें।", renterSafe: true, restorePercent: 0.4 },
      { id: "child-bed-f2", level: 2, textEn: "Use bright, cheerful colours here to balance the zone's heavier energy.", textHi: "इस क्षेत्र की भारी ऊर्जा को संतुलित करने के लिए उजले, खुशनुमा रंगों का उपयोग करें।", renterSafe: true, costRange: "Under ₹5,000", restorePercent: 0.2 },
    ],
  },
  {
    element: "guest_bedroom",
    severity: "moderate",
    points: 5,
    roomWeight: 1,
    condition: { kind: "room", roomType: "guest_bedroom", zonesAny: ["SW"], minOverlap: 0.4 },
    explanationEn: "A guest bedroom in the South-West, the household's own zone of stability, is traditionally considered less favourable than the North-West.",
    explanationHi: "गेस्ट बेडरूम का दक्षिण-पश्चिम में होना, जो घर का अपना स्थिरता का क्षेत्र है, उत्तर-पश्चिम की तुलना में कम उपयुक्त माना जाता है।",
    fixes: [
      { id: "guest-bed-f1", level: 1, textEn: "Keep guest stays short where possible, and keep this room light and uncluttered.", textHi: "जहां संभव हो मेहमानों का ठहराव कम रखें, और इस कमरे को हल्का और साफ़-सुथरा रखें।", renterSafe: true, restorePercent: 0.3 },
    ],
  },
  {
    element: "living",
    severity: "moderate",
    points: 5,
    roomWeight: 1,
    condition: { kind: "room", roomType: "living", zonesAny: ["SW"], minOverlap: 0.4 },
    explanationEn: "The living room is traditionally placed in the North or East for guests and gatherings; the South-West is better reserved for private, heavier rooms.",
    explanationHi: "लिविंग रूम परंपरागत रूप से मेहमानों और मिलने-जुलने के लिए उत्तर या पूर्व में रखा जाता है; दक्षिण-पश्चिम निजी, भारी कमरों के लिए अधिक उपयुक्त है।",
    fixes: [
      { id: "living-f1", level: 1, textEn: "Keep the seating arranged so guests naturally face North or East.", textHi: "बैठने की व्यवस्था ऐसी रखें कि मेहमानों का मुख उत्तर या पूर्व की ओर हो।", renterSafe: true, restorePercent: 0.3 },
      { id: "living-f2", level: 2, textEn: "Use welcoming, light colours here to offset the heavier zone.", textHi: "इस भारी क्षेत्र को संतुलित करने के लिए स्वागत योग्य, हल्के रंगों का उपयोग करें।", renterSafe: true, costRange: "Under ₹5,000", restorePercent: 0.2 },
    ],
  },
  {
    element: "study",
    severity: "moderate",
    points: 5,
    roomWeight: 1,
    condition: { kind: "room", roomType: "study", zonesAny: ["SW"], minOverlap: 0.4 },
    explanationEn: "A study room is traditionally placed in the North or East for clarity and focus; the South-West is considered a heavier, less ideal zone for it.",
    explanationHi: "अध्ययन कक्ष परंपरागत रूप से एकाग्रता के लिए उत्तर या पूर्व में रखा जाता है; दक्षिण-पश्चिम इसके लिए एक भारी, कम उपयुक्त क्षेत्र माना जाता है।",
    fixes: [
      { id: "study-f1", level: 1, textEn: "Face North or East while seated at the desk, regardless of the room's position.", textHi: "कमरे की स्थिति चाहे कुछ भी हो, डेस्क पर बैठते समय उत्तर या पूर्व की ओर मुख करें।", renterSafe: true, restorePercent: 0.5 },
    ],
  },
  {
    element: "bathroom",
    severity: "major",
    points: 9,
    roomWeight: 1.1,
    condition: { kind: "room", roomType: "bathroom", zonesAny: ["NE"], minOverlap: 0.3 },
    explanationEn: "A bathroom in the North-East, the zone traditionally kept light and open, is a common and fixable finding.",
    explanationHi: "उत्तर-पूर्व में बाथरूम होना, जो परंपरागत रूप से हल्का और खुला रखा जाता है, एक सामान्य और सुधार योग्य स्थिति है।",
    fixes: [
      { id: "bathroom-f1", level: 1, textEn: "Keep the door closed and the exhaust fan on when not in use.", textHi: "उपयोग न होने पर दरवाज़ा बंद रखें और एग्ज़ॉस्ट फैन चलाएं।", renterSafe: true, restorePercent: 0.25 },
      { id: "bathroom-f2", level: 2, textEn: "Place sea salt in a bowl inside the bathroom, changing it weekly.", textHi: "बाथरूम में एक कटोरी समुद्री नमक रखें और साप्ताहिक बदलें।", renterSafe: true, costRange: "Under ₹500", restorePercent: 0.15 },
    ],
  },
  {
    element: "toilet",
    severity: "major",
    points: 8,
    roomWeight: 1,
    condition: { kind: "room", roomType: "toilet", zonesAny: ["SW"], minOverlap: 0.3 },
    explanationEn: "A toilet in the South-West, the zone traditionally kept heaviest and most stable, is considered to unsettle that stability.",
    explanationHi: "दक्षिण-पश्चिम में शौचालय होना, जो परंपरागत रूप से सबसे स्थिर क्षेत्र माना जाता है, उस स्थिरता को बिगाड़ने वाला माना जाता है।",
    fixes: [
      { id: "toilet-sw-f1", level: 1, textEn: "Keep the toilet door closed and the exhaust fan on when not in use.", textHi: "उपयोग न होने पर शौचालय का दरवाज़ा बंद रखें और एग्ज़ॉस्ट फैन चलाएं।", renterSafe: true, restorePercent: 0.25 },
      { id: "toilet-sw-f2", level: 2, textEn: "Place sea salt in a bowl inside the toilet, changing it weekly.", textHi: "शौचालय में एक कटोरी समुद्री नमक रखें और साप्ताहिक बदलें।", renterSafe: true, costRange: "Under ₹500", restorePercent: 0.15 },
    ],
  },
  {
    element: "store",
    severity: "moderate",
    points: 6,
    roomWeight: 1,
    condition: { kind: "room", roomType: "store", zonesAny: ["NE"], minOverlap: 0.3 },
    explanationEn: "Heavy storage, cupboards or a store room in the North-East work against this zone's traditional role of staying light and open.",
    explanationHi: "उत्तर-पूर्व में भारी भंडारण, अलमारियाँ या स्टोर रूम इस क्षेत्र की हल्की और खुली रहने की परंपरागत भूमिका के विरुद्ध है।",
    fixes: [
      { id: "store-ne-f1", level: 1, textEn: "Keep this area as light and uncluttered as possible.", textHi: "इस क्षेत्र को यथासंभव हल्का और साफ़-सुथरा रखें।", renterSafe: true, restorePercent: 0.3 },
      { id: "store-ne-f2", level: 2, textEn: "Move the heaviest items toward the South or South-West instead.", textHi: "सबसे भारी सामान दक्षिण या दक्षिण-पश्चिम की ओर ले जाएं।", renterSafe: true, costRange: "Under ₹500", restorePercent: 0.3 },
    ],
  },
  {
    element: "stove",
    severity: "major",
    points: 9,
    roomWeight: 1.2,
    condition: { kind: "point", source: "fixture", fixtureType: "stove", zonesAny: ["NE"] },
    explanationEn: "A cooking stove in the North-East, the zone of calm and open energy, is considered to clash with the fire element.",
    explanationHi: "उत्तर-पूर्व में खाना पकाने का स्टोव होना, जो शांत और खुली ऊर्जा का क्षेत्र है, अग्नि तत्व से टकराव माना जाता है।",
    fixes: [
      { id: "stove-ne-f1", level: 2, textEn: "Shift the stove toward the South-East where possible.", textHi: "जहां संभव हो स्टोव को दक्षिण-पूर्व की ओर खिसकाएं।", renterSafe: false, safetyNote: "Involves gas/plumbing lines — use a licensed contractor.", restorePercent: 0.6 },
      { id: "stove-ne-f2", level: 2, textEn: "Add a small copper or terracotta accent near the North-East corner to balance the zone.", textHi: "क्षेत्र को संतुलित करने के लिए उत्तर-पूर्व कोने के पास तांबे या टेराकोटा की सजावट रखें।", renterSafe: true, costRange: "Under ₹500", restorePercent: 0.2 },
    ],
  },
  {
    element: "stove",
    severity: "major",
    points: 9,
    roomWeight: 1.2,
    condition: { kind: "point", source: "fixture", fixtureType: "stove", zonesAny: ["SW"] },
    explanationEn: "A cooking stove in the South-West, the zone of stability, is considered to unsettle that stability with the fire element.",
    explanationHi: "दक्षिण-पश्चिम में स्टोव होना, जो स्थिरता का क्षेत्र है, अग्नि तत्व से उस स्थिरता को बिगाड़ने वाला माना जाता है।",
    fixes: [
      { id: "stove-sw-f1", level: 2, textEn: "Shift the stove toward the South-East where possible.", textHi: "जहां संभव हो स्टोव को दक्षिण-पूर्व की ओर खिसकाएं।", renterSafe: false, safetyNote: "Involves gas/plumbing lines — use a licensed contractor.", restorePercent: 0.6 },
      { id: "stove-sw-f2", level: 2, textEn: "Add a small copper or terracotta accent nearby to balance the zone.", textHi: "क्षेत्र को संतुलित करने के लिए पास में तांबे या टेराकोटा की सजावट रखें।", renterSafe: true, costRange: "Under ₹500", restorePercent: 0.2 },
    ],
  },
  {
    element: "sink",
    severity: "moderate",
    points: 5,
    roomWeight: 1,
    condition: { kind: "point", source: "fixture", fixtureType: "sink", zonesAny: ["SE"] },
    explanationEn: "The kitchen sink is traditionally kept away from the South-East, the zone of fire, since water and fire elements are considered to clash there.",
    explanationHi: "रसोई का सिंक परंपरागत रूप से दक्षिण-पूर्व से दूर रखा जाता है, जो अग्नि का क्षेत्र है, क्योंकि वहाँ जल और अग्नि तत्वों का टकराव माना जाता है।",
    fixes: [
      { id: "sink-se-f1", level: 1, textEn: "Keep the sink and stove on different walls where possible.", textHi: "जहां संभव हो सिंक और स्टोव को अलग-अलग दीवारों पर रखें।", renterSafe: true, restorePercent: 0.3 },
      { id: "sink-se-f2", level: 3, textEn: "Relocate the sink toward the North or East during a renovation.", textHi: "नवीनीकरण के दौरान सिंक को उत्तर या पूर्व की ओर स्थानांतरित करें।", renterSafe: false, safetyNote: "Involves plumbing — use a licensed contractor.", restorePercent: 0.7 },
    ],
  },
  {
    element: "kitchen_layout",
    severity: "moderate",
    points: 6,
    roomWeight: 1.1,
    condition: { kind: "fixture_proximity", fixtureTypeA: "sink", fixtureTypeB: "stove", maxDistanceRatio: 0.12 },
    explanationEn: "The kitchen sink and the cooking stove placed directly next to each other is considered to let water and fire elements clash.",
    explanationHi: "रसोई का सिंक और स्टोव का एक-दूसरे के ठीक बगल में होना जल और अग्नि तत्वों के टकराव का कारण माना जाता है।",
    fixes: [
      { id: "kitchen-layout-f1", level: 1, textEn: "Leave at least a short gap or a counter divider between the sink and the stove.", textHi: "सिंक और स्टोव के बीच थोड़ा अंतर या काउंटर डिवाइडर रखें।", renterSafe: true, restorePercent: 0.4 },
      { id: "kitchen-layout-f2", level: 2, textEn: "Place a small wooden or plant divider between the two.", textHi: "दोनों के बीच एक छोटा लकड़ी का या पौधे का डिवाइडर रखें।", renterSafe: true, costRange: "Under ₹1,000", restorePercent: 0.2 },
    ],
  },
  {
    element: "water_tank",
    severity: "major",
    points: 9,
    roomWeight: 1.1,
    condition: { kind: "point", source: "fixture", fixtureType: "water_tank_underground", zonesAny: ["SW"] },
    explanationEn: "An underground water tank in the South-West, the zone of earth and stability, is considered to clash with that zone's stable element.",
    explanationHi: "दक्षिण-पश्चिम में भूमिगत पानी की टंकी होना, जो पृथ्वी और स्थिरता का क्षेत्र है, उस स्थिर तत्व से टकराव माना जाता है।",
    fixes: [
      { id: "tank-under-sw-f1", level: 1, textEn: "Where relocation isn't possible, keep this area well marked and undisturbed.", textHi: "जहां स्थानांतरण संभव न हो, इस क्षेत्र को स्पष्ट रूप से चिह्नित और अविचलित रखें।", renterSafe: true, restorePercent: 0.2 },
      { id: "tank-under-sw-f2", level: 3, textEn: "Plan any new underground tank toward the North or North-East instead.", textHi: "किसी भी नई भूमिगत टंकी की योजना उत्तर या उत्तर-पूर्व की ओर बनाएं।", renterSafe: false, safetyNote: "Involves excavation and plumbing — use a licensed contractor.", restorePercent: 0.6 },
    ],
  },
  {
    element: "water_tank",
    severity: "major",
    points: 9,
    roomWeight: 1.1,
    condition: { kind: "point", source: "fixture", fixtureType: "water_tank_overhead", zonesAny: ["NE"] },
    explanationEn: "An overhead water tank in the North-East, the zone traditionally kept light, is considered too heavy a structure for that corner.",
    explanationHi: "उत्तर-पूर्व में ओवरहेड पानी की टंकी होना, जो परंपरागत रूप से हल्का रखा जाने वाला क्षेत्र है, उस कोने के लिए अधिक भारी संरचना मानी जाती है।",
    fixes: [
      { id: "tank-over-ne-f1", level: 1, textEn: "Where relocation isn't possible, keep the tank as light and small as practical.", textHi: "जहां स्थानांतरण संभव न हो, टंकी को यथासंभव हल्का और छोटा रखें।", renterSafe: true, restorePercent: 0.2 },
      { id: "tank-over-ne-f2", level: 3, textEn: "Plan any new overhead tank toward the South or South-West instead.", textHi: "किसी भी नई ओवरहेड टंकी की योजना दक्षिण या दक्षिण-पश्चिम की ओर बनाएं।", renterSafe: false, safetyNote: "A structural/plumbing decision — confirm with your contractor.", restorePercent: 0.6 },
    ],
  },
  {
    element: "septic_tank",
    severity: "major",
    points: 10,
    roomWeight: 1.2,
    condition: { kind: "point", source: "fixture", fixtureType: "septic_tank", zonesAny: ["NE"] },
    explanationEn: "An underground septic tank in the North-East, the zone traditionally kept pure and light, is a common and important finding to address.",
    explanationHi: "उत्तर-पूर्व में भूमिगत सेप्टिक टैंक होना, जो परंपरागत रूप से पवित्र और हल्का रखा जाने वाला क्षेत्र है, एक सामान्य और महत्वपूर्ण स्थिति है।",
    fixes: [
      { id: "septic-ne-f1", level: 1, textEn: "Where relocation isn't possible, keep the area above it clean and undisturbed.", textHi: "जहां स्थानांतरण संभव न हो, इसके ऊपर के क्षेत्र को साफ़ और अविचलित रखें।", renterSafe: true, restorePercent: 0.15 },
      { id: "septic-ne-f2", level: 4, textEn: "Relocate the septic tank toward the North-West or West during a renovation.", textHi: "नवीनीकरण के दौरान सेप्टिक टैंक को उत्तर-पश्चिम या पश्चिम की ओर स्थानांतरित करें।", renterSafe: false, safetyNote: "Involves excavation and sanitation work — use a licensed contractor.", restorePercent: 0.8 },
    ],
  },
  {
    element: "septic_tank",
    severity: "major",
    points: 8,
    roomWeight: 1,
    condition: { kind: "point", source: "fixture", fixtureType: "septic_tank", zonesAny: ["SW"] },
    explanationEn: "An underground septic tank in the South-West is considered to work against that zone's role as the home's most stable, grounded corner.",
    explanationHi: "दक्षिण-पश्चिम में भूमिगत सेप्टिक टैंक होना, इस क्षेत्र की सबसे स्थिर और मजबूत कोने की भूमिका के विरुद्ध माना जाता है।",
    fixes: [
      { id: "septic-sw-f1", level: 1, textEn: "Where relocation isn't possible, keep the area above it clean and undisturbed.", textHi: "जहां स्थानांतरण संभव न हो, इसके ऊपर के क्षेत्र को साफ़ और अविचलित रखें।", renterSafe: true, restorePercent: 0.15 },
      { id: "septic-sw-f2", level: 4, textEn: "Relocate the septic tank toward the North-West or West during a renovation.", textHi: "नवीनीकरण के दौरान सेप्टिक टैंक को उत्तर-पश्चिम या पश्चिम की ओर स्थानांतरित करें।", renterSafe: false, safetyNote: "Involves excavation and sanitation work — use a licensed contractor.", restorePercent: 0.7 },
    ],
  },
  {
    element: "water_source",
    severity: "moderate",
    points: 5,
    roomWeight: 1,
    condition: { kind: "point", source: "fixture", fixtureType: "borewell", zonesAny: ["SE"] },
    explanationEn: "An underground water source such as a borewell is traditionally favoured in the North-East; the South-East, the zone of fire, is considered less suitable.",
    explanationHi: "बोरवेल जैसा भूमिगत जल स्रोत परंपरागत रूप से उत्तर-पूर्व में उपयुक्त माना जाता है; दक्षिण-पूर्व, जो अग्नि का क्षेत्र है, कम उपयुक्त है।",
    fixes: [
      { id: "borewell-se-f1", level: 1, textEn: "Where relocation isn't possible, keep this area clean and give it good drainage.", textHi: "जहां स्थानांतरण संभव न हो, इस क्षेत्र को साफ़ रखें और अच्छी निकासी दें।", renterSafe: true, restorePercent: 0.3 },
      { id: "borewell-se-f2", level: 3, textEn: "Plan any new borewell toward the North-East instead.", textHi: "किसी भी नए बोरवेल की योजना उत्तर-पूर्व की ओर बनाएं।", renterSafe: false, safetyNote: "Involves drilling — use a licensed contractor.", restorePercent: 0.6 },
    ],
  },
  {
    element: "store",
    severity: "minor",
    points: 3,
    roomWeight: 0.8,
    condition: { kind: "room_absent", roomType: "store", zone: "SW", minOverlap: 0.3 },
    explanationEn: "No heavy storage or cupboards in the South-West is a minor missed opportunity — this zone traditionally benefits from being kept weighted and grounded.",
    explanationHi: "दक्षिण-पश्चिम में भारी भंडारण या अलमारियों की अनुपस्थिति एक छोटी सी चूक है — यह क्षेत्र परंपरागत रूप से भारी और स्थिर रखे जाने से लाभान्वित होता है।",
    fixes: [
      { id: "store-absent-sw-f1", level: 2, textEn: "Place a heavy wardrobe or storage unit in the South-West where convenient.", textHi: "जहां सुविधाजनक हो दक्षिण-पश्चिम में एक भारी अलमारी या स्टोरेज यूनिट रखें।", renterSafe: true, costRange: "Under ₹10,000", restorePercent: 0.5 },
    ],
  },
  {
    element: "corner_extension",
    severity: "major",
    points: 8,
    roomWeight: 1.2,
    condition: { kind: "corner", corner: "SW", issueKind: "extended" },
    explanationEn: "The South-West corner extends further out than the walls either side of it — an irregular shape traditionally considered to disturb this zone's stability, even though the zone itself favours weight.",
    explanationHi: "दक्षिण-पश्चिम कोना दोनों ओर की दीवारों से अधिक बाहर निकला हुआ है — यह अनियमित आकार परंपरागत रूप से इस क्षेत्र की स्थिरता को बिगाड़ने वाला माना जाता है।",
    fixes: [
      { id: "corner-sw-ext-f1", level: 1, textEn: "Keep this extended area uncluttered, well used, and not left as dead space.", textHi: "इस विस्तारित क्षेत्र को साफ़-सुथरा, उपयोग में रखें, और खाली न छोड़ें।", renterSafe: true, restorePercent: 0.3 },
      { id: "corner-sw-ext-f2", level: 2, textEn: "Place a heavy, grounded object here to work with the zone's own weight.", textHi: "इस क्षेत्र के अपने भार के साथ काम करने के लिए यहां एक भारी, स्थिर वस्तु रखें।", renterSafe: true, costRange: "Under ₹5,000", restorePercent: 0.2 },
    ],
  },
  {
    element: "corner_extension",
    severity: "minor",
    points: 0,
    roomWeight: 1,
    condition: { kind: "corner", corner: "NE", issueKind: "extended" },
    explanationEn: "The North-East corner extends further out than the walls either side of it — traditionally considered a favourable trait, giving this light, open zone even more room. This doesn't affect your score — it's working in your favour.",
    explanationHi: "उत्तर-पूर्व कोना दोनों ओर की दीवारों से अधिक बाहर निकला हुआ है — परंपरागत रूप से यह एक शुभ विशेषता मानी जाती है। यह आपके स्कोर को प्रभावित नहीं करता — यह आपके पक्ष में काम कर रहा है।",
    fixes: [
      { id: "corner-ne-ext-f1", level: 1, textEn: "Keep this corner open, light and clutter-free to make the most of it.", textHi: "इसका पूरा लाभ लेने के लिए इस कोने को खुला, हल्का और साफ़-सुथरा रखें।", renterSafe: true, restorePercent: 1 },
    ],
  },
  {
    element: "corner_cut",
    severity: "moderate",
    points: 6,
    roomWeight: 1,
    condition: { kind: "corner", corner: "NW", issueKind: "missing" },
    explanationEn: "The North-West corner is missing or cut short. This zone, associated with air and movement, is traditionally kept complete for guests and daily activity to flow well.",
    explanationHi: "उत्तर-पश्चिम कोना कटा हुआ या अधूरा है। वायु और गति से जुड़ा यह क्षेत्र परंपरागत रूप से पूर्ण रखा जाता है ताकि मेहमानों और दैनिक गतिविधियों का प्रवाह बना रहे।",
    fixes: [
      { id: "corner-nw-f1", level: 2, textEn: "Place a mirror on the inner wall of the cut corner to visually complete the shape.", textHi: "कटे कोने की भीतरी दीवार पर एक शीशा लगाएं ताकि आकार पूर्ण दिखे।", renterSafe: true, costRange: "Under ₹500", restorePercent: 0.3 },
    ],
  },
  {
    element: "corner_extension",
    severity: "moderate",
    points: 5,
    roomWeight: 1,
    condition: { kind: "corner", corner: "NW", issueKind: "extended" },
    explanationEn: "The North-West corner extends further out than the walls either side of it — a minor irregularity in this zone of air and movement.",
    explanationHi: "उत्तर-पश्चिम कोना दोनों ओर की दीवारों से अधिक बाहर निकला हुआ है — वायु और गति के इस क्षेत्र में एक छोटी अनियमितता।",
    fixes: [
      { id: "corner-nw-ext-f1", level: 1, textEn: "Keep this extended area well ventilated and uncluttered.", textHi: "इस विस्तारित क्षेत्र को हवादार और साफ़-सुथरा रखें।", renterSafe: true, restorePercent: 0.4 },
    ],
  },
  {
    element: "stove",
    severity: "moderate",
    points: 5,
    roomWeight: 1,
    condition: null, // needs the cook's facing direction — not modelled by the condition schema, stays admin-only
    explanationEn: "The cook facing South while cooking is traditionally considered less favourable than facing East.",
    explanationHi: "खाना बनाते समय दक्षिण की ओर मुख करना पूर्व की ओर मुख करने की तुलना में कम उपयुक्त माना जाता है।",
    fixes: [
      { id: "cook-facing-f1", level: 1, textEn: "Reposition yourself (or the stove) so you face East while cooking.", textHi: "खाना बनाते समय पूर्व की ओर मुख हो, इसके लिए स्वयं (या स्टोव) को समायोजित करें।", renterSafe: true, restorePercent: 0.6 },
    ],
  },
  {
    element: "kitchen",
    severity: "minor",
    points: 3,
    roomWeight: 0.8,
    condition: null, // needs both entrances' relative facing — not modelled by the condition schema, stays admin-only
    explanationEn: "A kitchen entrance directly opposite the main entrance is traditionally considered to let the home's energy pass straight through without settling.",
    explanationHi: "रसोई का प्रवेश द्वार मुख्य प्रवेश द्वार के ठीक सामने होना, घर की ऊर्जा को बिना ठहरे सीधे गुज़र जाने देने वाला माना जाता है।",
    fixes: [
      { id: "kitchen-opp-door-f1", level: 2, textEn: "Hang a curtain, screen or small partition between the two entrances.", textHi: "दोनों प्रवेश द्वारों के बीच एक पर्दा, स्क्रीन या छोटा विभाजन लगाएं।", renterSafe: true, costRange: "Under ₹1,000", restorePercent: 0.4 },
    ],
  },
  {
    element: "bed",
    severity: "moderate",
    points: 5,
    roomWeight: 1,
    condition: null, // needs the bed's own facing direction — not modelled by the condition schema, stays admin-only
    explanationEn: "Sleeping with the headboard facing North is traditionally considered to disturb sleep, as it runs against the body's natural magnetic alignment.",
    explanationHi: "सिरहाना उत्तर की ओर करके सोना परंपरागत रूप से नींद में बाधा डालने वाला माना जाता है, क्योंकि यह शरीर के प्राकृतिक चुंबकीय संतुलन के विरुद्ध है।",
    fixes: [
      { id: "bed-north-f1", level: 1, textEn: "Turn the bed so the headboard faces South or East instead.", textHi: "बिस्तर को इस तरह घुमाएं कि सिरहाना दक्षिण या पूर्व की ओर हो।", renterSafe: true, restorePercent: 0.7 },
    ],
  },
  {
    element: "bed",
    severity: "moderate",
    points: 6,
    roomWeight: 1,
    condition: null, // needs mirror position relative to the bed — not modelled by the condition schema, stays admin-only
    explanationEn: "A mirror that directly reflects the bed is traditionally considered to disturb sleep and create tension between couples.",
    explanationHi: "बिस्तर को सीधे प्रतिबिंबित करने वाला शीशा परंपरागत रूप से नींद में बाधा और दांपत्य तनाव का कारण माना जाता है।",
    fixes: [
      { id: "mirror-bed-f1", level: 1, textEn: "Cover the mirror at night, or reposition it so it doesn't face the bed.", textHi: "रात में शीशे को ढक दें, या इसे इस तरह रखें कि यह बिस्तर के सामने न हो।", renterSafe: true, restorePercent: 0.8 },
    ],
  },
  {
    element: "bed",
    severity: "moderate",
    points: 6,
    roomWeight: 1,
    condition: null, // needs ceiling-beam position — not captured by the plan schema, stays admin-only
    explanationEn: "A bed positioned directly under an exposed ceiling beam is traditionally considered to create a feeling of pressure over the sleeper.",
    explanationHi: "छत के खुले बीम के ठीक नीचे बिस्तर होना परंपरागत रूप से सोने वाले पर दबाव का अनुभव कराने वाला माना जाता है।",
    fixes: [
      { id: "bed-beam-f1", level: 1, textEn: "Shift the bed so it isn't directly under the beam.", textHi: "बिस्तर को इस तरह खिसकाएं कि वह बीम के ठीक नीचे न हो।", renterSafe: true, restorePercent: 0.7 },
      { id: "bed-beam-f2", level: 2, textEn: "If the bed can't be moved, add a false ceiling panel or canopy to visually break the beam's line.", textHi: "यदि बिस्तर नहीं हटाया जा सकता, तो बीम की रेखा को दृष्टि से तोड़ने के लिए एक फॉल्स सीलिंग पैनल या कैनोपी लगाएं।", renterSafe: false, safetyNote: "Ceiling work — use a licensed contractor.", restorePercent: 0.5 },
    ],
  },
  {
    element: "bed",
    severity: "minor",
    points: 3,
    roomWeight: 0.8,
    condition: null, // needs the door-vs-bed sightline — not modelled by the condition schema, stays admin-only
    explanationEn: "A bedroom entrance that directly faces the bed is traditionally considered to disturb restful sleep.",
    explanationHi: "बेडरूम का प्रवेश द्वार बिस्तर के ठीक सामने होना परंपरागत रूप से आरामदायक नींद में बाधा डालने वाला माना जाता है।",
    fixes: [
      { id: "door-faces-bed-f1", level: 1, textEn: "Where possible, angle the bed so it isn't in direct line with the door.", textHi: "जहां संभव हो, बिस्तर को इस तरह मोड़ें कि वह दरवाज़े की सीधी रेखा में न हो।", renterSafe: true, restorePercent: 0.5 },
    ],
  },
  {
    element: "master_bedroom",
    severity: "minor",
    points: 3,
    roomWeight: 0.8,
    condition: null, // needs multi-floor room stacking — the plan schema only captures one floor, stays admin-only
    explanationEn: "A master bedroom directly above the kitchen, in a multi-floor home, is traditionally considered to place a resting zone over a zone of fire.",
    explanationHi: "बहु-मंज़िला घर में मास्टर बेडरूम का रसोई के ठीक ऊपर होना एक विश्राम क्षेत्र को अग्नि क्षेत्र के ऊपर रखने जैसा माना जाता है।",
    fixes: [
      { id: "mbr-above-kitchen-f1", level: 1, textEn: "Keep the floor between them well insulated from heat where practical.", textHi: "जहां व्यावहारिक हो, दोनों के बीच के फर्श को गर्मी से अच्छी तरह सुरक्षित रखें।", renterSafe: true, restorePercent: 0.3 },
    ],
  },
  {
    element: "blocked_direction",
    severity: "moderate",
    points: 6,
    roomWeight: 1.1,
    condition: null, // needs obstruction data outside the plot boundary — not captured, stays admin-only
    explanationEn: "The North side of the home being heavily blocked — by a wall, a neighbouring structure or dense trees — is traditionally considered to restrict the flow of wealth-related energy.",
    explanationHi: "घर की उत्तर दिशा का भारी अवरोध — दीवार, पड़ोसी संरचना या घने पेड़ों से — परंपरागत रूप से धन से जुड़ी ऊर्जा के प्रवाह को सीमित करने वाला माना जाता है।",
    fixes: [
      { id: "blocked-north-f1", level: 1, textEn: "Keep whatever opening exists on this side as clear and unobstructed as possible.", textHi: "इस दिशा में जो भी खुला स्थान है उसे यथासंभव साफ़ और अवरोध-मुक्त रखें।", renterSafe: true, restorePercent: 0.3 },
    ],
  },
  {
    element: "blocked_direction",
    severity: "moderate",
    points: 6,
    roomWeight: 1.1,
    condition: null, // needs obstruction data outside the plot boundary — not captured, stays admin-only
    explanationEn: "The East side of the home being heavily blocked is traditionally considered to restrict morning light and the energy it brings.",
    explanationHi: "घर की पूर्व दिशा का भारी अवरोध परंपरागत रूप से सुबह की रोशनी और उससे मिलने वाली ऊर्जा को सीमित करने वाला माना जाता है।",
    fixes: [
      { id: "blocked-east-f1", level: 1, textEn: "Keep whatever opening exists on this side as clear and unobstructed as possible.", textHi: "इस दिशा में जो भी खुला स्थान है उसे यथासंभव साफ़ और अवरोध-मुक्त रखें।", renterSafe: true, restorePercent: 0.3 },
    ],
  },
  {
    element: "excessive_openings",
    severity: "moderate",
    points: 5,
    roomWeight: 1,
    condition: null, // needs a door/window count per wall — not captured by the plan schema, stays admin-only
    explanationEn: "Excessive doors or windows on the South-West side are traditionally considered to weaken this zone's stability.",
    explanationHi: "दक्षिण-पश्चिम दिशा में अत्यधिक दरवाज़े या खिड़कियाँ परंपरागत रूप से इस क्षेत्र की स्थिरता को कमज़ोर करने वाली मानी जाती हैं।",
    fixes: [
      { id: "excess-open-sw-f1", level: 1, textEn: "Keep South-West openings smaller and less used than those on the North or East.", textHi: "दक्षिण-पश्चिम के खुले स्थानों को उत्तर या पूर्व की तुलना में छोटा और कम उपयोग में रखें।", renterSafe: true, restorePercent: 0.3 },
      { id: "excess-open-sw-f2", level: 2, textEn: "Use heavier curtains on South-West windows to add a sense of weight.", textHi: "भार का अनुभव जोड़ने के लिए दक्षिण-पश्चिम की खिड़कियों पर भारी पर्दे लगाएं।", renterSafe: true, costRange: "Under ₹2,000", restorePercent: 0.2 },
    ],
  },
  {
    element: "slope",
    severity: "major",
    points: 9,
    roomWeight: 1.3,
    condition: null, // a home-mode floor-slope reading is never taken (only plot mode takes one) — stays admin-only
    explanationEn: "A home's floor sloping toward the South-West, so water drains that way, is traditionally considered unfavourable — water should ideally drain toward the North-East.",
    explanationHi: "घर के फर्श का दक्षिण-पश्चिम की ओर ढलान होना, जिससे पानी उस दिशा में बहे, परंपरागत रूप से अशुभ माना जाता है — पानी को आदर्श रूप से उत्तर-पूर्व की ओर बहना चाहिए।",
    fixes: [
      { id: "slope-sw-f1", level: 1, textEn: "Where correction isn't possible, keep the South-West end well sealed against dampness.", textHi: "जहां सुधार संभव न हो, दक्षिण-पश्चिम सिरे को नमी से अच्छी तरह सुरक्षित रखें।", renterSafe: true, restorePercent: 0.2 },
      { id: "slope-sw-f2", level: 3, textEn: "Correct the slope during flooring work so water drains toward the North-East instead.", textHi: "फर्श के काम के दौरान ढलान को ठीक करें ताकि पानी उत्तर-पूर्व की ओर बहे।", renterSafe: false, safetyNote: "Flooring/civil work — use a licensed contractor.", restorePercent: 0.6 },
    ],
  },
  {
    element: "slope",
    severity: "minor",
    points: 0,
    roomWeight: 1,
    condition: null, // a home-mode floor-slope reading is never taken (only plot mode takes one) — stays admin-only
    explanationEn: "A home's floor sloping toward the North-East, so water drains that way, is traditionally considered a favourable trait. This doesn't affect your score — it's working in your favour.",
    explanationHi: "घर के फर्श का उत्तर-पूर्व की ओर ढलान होना, जिससे पानी उस दिशा में बहे, परंपरागत रूप से एक शुभ विशेषता मानी जाती है। यह आपके स्कोर को प्रभावित नहीं करता — यह आपके पक्ष में काम कर रहा है।",
    fixes: [
      { id: "slope-ne-f1", level: 1, textEn: "Keep the North-East drainage path clear so this natural advantage keeps working.", textHi: "इस प्राकृतिक लाभ को बनाए रखने के लिए उत्तर-पूर्व की निकासी का रास्ता साफ़ रखें।", renterSafe: true, restorePercent: 1 },
    ],
  },
];

/** Deterministic ids (stable across test runs) — the real DB rows use cuids instead, generated at seed time. */
export function placeholderRulesAsRuleRows(): RuleRow[] {
  return PLACEHOLDER_RULES.map((rule, i) => ({ id: `${rule.element}-${i}`, ...rule }));
}

// §4 business mode (shop/office/clinic) — same placeholder-content caveat as PLACEHOLDER_RULES above.
export const BUSINESS_RULES: PlaceholderRule[] = [
  {
    element: "main_door",
    severity: "major",
    points: 12,
    roomWeight: 1.6,
    condition: { kind: "point", source: "main_door", zonesAny: except(["N", "E", "NE"]) },
    explanationEn: "The shop's entrance is considered its main point of energy entry; a North, East or North-East facing entrance is traditionally favoured for business.",
    explanationHi: "दुकान का प्रवेश द्वार व्यापार में ऊर्जा के प्रवेश का मुख्य बिंदु माना जाता है; उत्तर, पूर्व या उत्तर-पूर्व मुखी प्रवेश व्यापार के लिए परंपरागत रूप से शुभ माना जाता है।",
    fixes: [
      { id: "biz-door-f1", level: 1, textEn: "Keep the entrance well lit, clean and free of obstruction.", textHi: "प्रवेश द्वार को रोशन, साफ़ और बाधा-रहित रखें।", renterSafe: true, restorePercent: 0.2 },
      { id: "biz-door-f2", level: 2, textEn: "Place an auspicious symbol or nameplate above the entrance.", textHi: "प्रवेश द्वार के ऊपर एक शुभ चिन्ह या नेमप्लेट लगाएं।", renterSafe: true, costRange: "Under ₹500", restorePercent: 0.15 },
    ],
  },
  {
    element: "cash_counter",
    severity: "major",
    points: 10,
    roomWeight: 1.5,
    condition: { kind: "room", roomType: "cash_counter", zonesAny: except(["N", "NE"]), minOverlap: 0.4 },
    explanationEn: "The cash counter is traditionally placed in the North or North-East, with the cashier facing North or East while handling money.",
    explanationHi: "कैश काउंटर परंपरागत रूप से उत्तर या उत्तर-पूर्व में रखा जाता है, और पैसे संभालते समय कैशियर का मुख उत्तर या पूर्व की ओर होना चाहिए।",
    fixes: [
      { id: "biz-cash-f1", level: 1, textEn: "Seat the cashier so they face North or East while at the counter.", textHi: "कैशियर को इस तरह बिठाएं कि काउंटर पर रहते समय उसका मुख उत्तर या पूर्व की ओर हो।", renterSafe: true, restorePercent: 0.4 },
      { id: "biz-cash-f2", level: 2, textEn: "Keep the cash drawer/till on the counter's North side.", textHi: "कैश दराज़ को काउंटर के उत्तर दिशा में रखें।", renterSafe: true, costRange: "Under ₹500", restorePercent: 0.2 },
    ],
  },
  {
    element: "owner_seat",
    severity: "moderate",
    points: 7,
    roomWeight: 1.3,
    condition: { kind: "room", roomType: "owner_seat", zonesAny: except(["SW"]), minOverlap: 0.4 },
    explanationEn: "The owner's or manager's seat is traditionally placed in the South-West, facing North or East, with a solid wall behind — not the entrance.",
    explanationHi: "मालिक या प्रबंधक की सीट परंपरागत रूप से दक्षिण-पश्चिम में, उत्तर या पूर्व की ओर मुख करके रखी जाती है, पीछे ठोस दीवार हो — प्रवेश द्वार नहीं।",
    fixes: [
      { id: "biz-owner-f1", level: 1, textEn: "Face North or East while seated at this desk, with a solid wall behind you.", textHi: "इस डेस्क पर बैठते समय उत्तर या पूर्व की ओर मुख करें, पीछे ठोस दीवार हो।", renterSafe: true, restorePercent: 0.4 },
    ],
  },
  {
    element: "stock_area",
    severity: "moderate",
    points: 6,
    roomWeight: 1,
    condition: { kind: "room", roomType: "stock_area", zonesAny: except(["S", "SW", "W"]), minOverlap: 0.4 },
    explanationEn: "Stock and inventory are traditionally stored in the South, South-West or West — the heavier, more stable zones.",
    explanationHi: "स्टॉक और इन्वेंट्री परंपरागत रूप से दक्षिण, दक्षिण-पश्चिम या पश्चिम में रखी जाती है — ये अधिक स्थिर क्षेत्र माने जाते हैं।",
    fixes: [
      { id: "biz-stock-f1", level: 2, textEn: "Move the heaviest stock toward the South or South-West wall where possible.", textHi: "जहां संभव हो, सबसे भारी स्टॉक दक्षिण या दक्षिण-पश्चिम दीवार की ओर रखें।", renterSafe: true, costRange: "Under ₹5,000", restorePercent: 0.3 },
    ],
  },
];

// §4 plot mode (empty plot, before building) — same placeholder-content caveat as PLACEHOLDER_RULES above.
export const PLOT_RULES: PlaceholderRule[] = [
  {
    element: "main_door", // the plot's road-facing side, using the same "main entrance" condition/field as a built home's door
    severity: "major",
    points: 10,
    roomWeight: 1.5,
    condition: { kind: "point", source: "main_door", zonesAny: except(["N", "E", "NE"]) },
    explanationEn: "A plot with its road on the North or East side is traditionally considered most favourable.",
    explanationHi: "जिस प्लॉट की सड़क उत्तर या पूर्व दिशा में हो, उसे परंपरागत रूप से सबसे शुभ माना जाता है।",
    fixes: [
      { id: "plot-road-f1", level: 1, textEn: "Plan the main entrance gate on the North or East boundary wall.", textHi: "मुख्य प्रवेश गेट उत्तर या पूर्व की सीमा दीवार पर बनाने की योजना बनाएं।", renterSafe: true, restorePercent: 0.4 },
    ],
  },
  {
    element: "slope",
    severity: "major",
    points: 8,
    roomWeight: 1.4,
    condition: { kind: "slope", zonesAny: except(["N", "E", "NE"]) },
    explanationEn: "The plot should traditionally slope downward toward the North, East or North-East, so water drains that way.",
    explanationHi: "प्लॉट को परंपरागत रूप से उत्तर, पूर्व या उत्तर-पूर्व की ओर ढलान वाला होना चाहिए, ताकि पानी उसी दिशा में बहे।",
    fixes: [
      { id: "plot-slope-f1", level: 3, textEn: "Grade the final construction plinth so rainwater is directed toward the North-East corner.", textHi: "निर्माण की अंतिम नींव को इस तरह ढालें कि बारिश का पानी उत्तर-पूर्व कोने की ओर बहे।", renterSafe: false, safetyNote: "Involves site grading — use a licensed civil contractor.", restorePercent: 0.5 },
    ],
  },
  {
    element: "corner_cut",
    severity: "moderate",
    points: 6,
    roomWeight: 1,
    condition: { kind: "corner", corner: "NE", issueKind: "missing" },
    explanationEn: "The plot's North-East corner is cut short. This corner is traditionally kept the most open and complete.",
    explanationHi: "प्लॉट का उत्तर-पूर्व कोना कटा हुआ है। इस कोने को परंपरागत रूप से सबसे खुला और पूर्ण रखा जाता है।",
    fixes: [
      { id: "plot-corner-ne-f1", level: 1, textEn: "Keep this corner of the plot open and unbuilt where the design allows.", textHi: "डिज़ाइन में जहां संभव हो, प्लॉट के इस कोने को खुला और निर्माण-मुक्त रखें।", renterSafe: true, restorePercent: 0.3 },
    ],
  },
  {
    element: "corner_cut",
    severity: "moderate",
    points: 6,
    roomWeight: 1,
    condition: { kind: "corner", corner: "SW", issueKind: "missing" },
    explanationEn: "The plot's South-West corner is cut short. This corner is traditionally kept the heaviest and most complete.",
    explanationHi: "प्लॉट का दक्षिण-पश्चिम कोना कटा हुआ है। इस कोने को परंपरागत रूप से सबसे भारी और पूर्ण रखा जाता है।",
    fixes: [
      { id: "plot-corner-sw-f1", level: 3, textEn: "Plan the heaviest part of the construction (e.g. a staircase or storeroom) toward this corner.", textHi: "निर्माण का सबसे भारी हिस्सा (जैसे सीढ़ी या स्टोररूम) इस कोने की ओर रखने की योजना बनाएं।", renterSafe: false, safetyNote: "A structural design decision — confirm with your architect.", restorePercent: 0.4 },
    ],
  },
];
