import type { RoomType } from "./plan-schema";

// PLACEHOLDER CONTENT — not reviewed by a Vastu consultant yet, same status as the seeded Rule rows.
export const PLACEMENT_GUIDE: Partial<Record<RoomType, { en: string; hi: string }>> = {
  master_bedroom: {
    en: "Bed head toward the South or East. Avoid sleeping directly under a beam.",
    hi: "बिस्तर का सिरहाना दक्षिण या पूर्व की ओर रखें। बीम के ठीक नीचे सोने से बचें।",
  },
  bedroom: {
    en: "Bed head toward the South or East, with a clear walking path to the door.",
    hi: "बिस्तर का सिरहाना दक्षिण या पूर्व की ओर, दरवाज़े तक साफ़ रास्ता रखते हुए।",
  },
  children_bedroom: {
    en: "North-West or West is best, bed head toward the South or East.",
    hi: "उत्तर-पश्चिम या पश्चिम सबसे उपयुक्त, बिस्तर का सिरहाना दक्षिण या पूर्व की ओर।",
  },
  guest_bedroom: {
    en: "North-West is best for a guest room, so guests don't linger too long.",
    hi: "अतिथि कक्ष के लिए उत्तर-पश्चिम सबसे उपयुक्त है।",
  },
  study: {
    en: "Desk facing East or North, with your back to a solid wall, not the door.",
    hi: "डेस्क का मुख पूर्व या उत्तर की ओर, पीठ ठोस दीवार की ओर, दरवाज़े की ओर नहीं।",
  },
  puja: {
    en: "Idols/pictures facing West, so you face East while praying.",
    hi: "मूर्तियाँ/चित्र पश्चिम की ओर, ताकि पूजा करते समय आपका मुख पूर्व की ओर हो।",
  },
  kitchen: {
    en: "Stove in the South-East corner of the kitchen, cook facing East.",
    hi: "स्टोव रसोई के दक्षिण-पूर्व कोने में, पकाते समय मुख पूर्व की ओर।",
  },
  living: {
    en: "Heavy furniture (storage units, bulky sofas) along the South or West walls.",
    hi: "भारी फर्नीचर (स्टोरेज यूनिट, भारी सोफे) दक्षिण या पश्चिम की दीवारों के साथ।",
  },
  toilet: {
    en: "Best in the North-West. Keep the door closed and the seat not facing North-South.",
    hi: "उत्तर-पश्चिम में सबसे उपयुक्त। दरवाज़ा बंद रखें और सीट का मुख उत्तर-दक्षिण न हो।",
  },
  bathroom: {
    en: "Best in the North-West or West. Keep the door closed and the exhaust fan on when not in use.",
    hi: "उत्तर-पश्चिम या पश्चिम में सबसे उपयुक्त। उपयोग न होने पर दरवाज़ा बंद रखें और एग्ज़ॉस्ट फैन चलाएं।",
  },
  store: {
    en: "South or South-West wall, away from the main living area. Keep it uncluttered, not overstuffed.",
    hi: "दक्षिण या दक्षिण-पश्चिम दीवार पर, मुख्य रहने की जगह से दूर। अव्यवस्थित न रखें।",
  },
  staircase: {
    en: "Rises from North to South or East to West, in clockwise turns, away from the centre of the home.",
    hi: "उत्तर से दक्षिण या पूर्व से पश्चिम की ओर, दक्षिणावर्त मोड़ में, घर के केंद्र से दूर।",
  },
  balcony: {
    en: "North or East facing, kept open and light — avoid stacking heavy storage here.",
    hi: "उत्तर या पूर्व मुखी, खुला और हल्का रखें — यहाँ भारी सामान न रखें।",
  },
  dining: {
    en: "West of the kitchen, with the family facing East or West while eating.",
    hi: "रसोई के पश्चिम में, भोजन करते समय परिवार का मुख पूर्व या पश्चिम की ओर।",
  },
  garage: {
    en: "North-West corner of the plot, with enough clearance to not block the main entrance's energy.",
    hi: "प्लॉट के उत्तर-पश्चिम कोने में, मुख्य प्रवेश द्वार के रास्ते में बाधा न बने इतनी जगह के साथ।",
  },
  cash_counter: {
    en: "Faces North (the direction of Kubera, wealth) with the cashier's back to a solid wall, not a door.",
    hi: "उत्तर की ओर मुख (कुबेर, धन की दिशा), कैशियर की पीठ ठोस दीवार की ओर, दरवाज़े की ओर नहीं।",
  },
  owner_seat: {
    en: "South-West of the shop/office, facing North or East, with a solid wall behind for support.",
    hi: "दुकान/कार्यालय के दक्षिण-पश्चिम में, उत्तर या पूर्व की ओर मुख, पीछे ठोस दीवार का सहारा।",
  },
  stock_area: {
    en: "South or West wall, with heavier stock kept lower and toward the South-West.",
    hi: "दक्षिण या पश्चिम दीवार पर, भारी सामान नीचे और दक्षिण-पश्चिम की ओर रखें।",
  },
  reception: {
    en: "Near the North or East entrance, open and welcoming, never directly facing a toilet or staircase.",
    hi: "उत्तर या पूर्व प्रवेश के पास, खुला और स्वागत योग्य, कभी भी शौचालय या सीढ़ी के सामने नहीं।",
  },
  cabin: {
    en: "South-West for the senior-most person, desk facing North or East with a solid wall behind.",
    hi: "वरिष्ठतम व्यक्ति के लिए दक्षिण-पश्चिम, डेस्क का मुख उत्तर या पूर्व, पीछे ठोस दीवार।",
  },
};

export const COLOUR_SCHEME: Partial<Record<RoomType, { en: string; hi: string }>> = {
  master_bedroom: { en: "Warm, grounding tones — terracotta, deep beige, soft rose.", hi: "गर्म, स्थिर रंग — टेराकोटा, गहरा बेज, हल्का गुलाबी।" },
  bedroom: { en: "Calm pastels — light blue, soft green, warm cream.", hi: "शांत हल्के रंग — हल्का नीला, हल्का हरा, गर्म क्रीम।" },
  children_bedroom: { en: "Bright, cheerful tones — light yellow, soft green, sky blue.", hi: "उजले, खुशनुमा रंग — हल्का पीला, हल्का हरा, आसमानी नीला।" },
  guest_bedroom: { en: "Neutral, welcoming tones — warm white, soft beige.", hi: "न्यूट्रल, स्वागत करने वाले रंग — गर्म सफेद, हल्का बेज।" },
  kitchen: { en: "Energising warm tones — orange, yellow, warm white.", hi: "ऊर्जावान गर्म रंग — नारंगी, पीला, गर्म सफेद।" },
  living: { en: "Welcoming neutrals — warm white, light yellow, soft green.", hi: "स्वागत करने वाले न्यूट्रल रंग — गर्म सफेद, हल्का पीला, हल्का हरा।" },
  puja: { en: "Light, sacred tones — white, light yellow, sandalwood.", hi: "हल्के, पवित्र रंग — सफेद, हल्का पीला, चंदन।" },
  study: { en: "Focus-friendly tones — light green, pale blue, white.", hi: "ध्यान केंद्रित करने वाले रंग — हल्का हरा, हल्का नीला, सफेद।" },
  toilet: { en: "Light, clean tones — white, pale blue, pale grey.", hi: "हल्के, स्वच्छ रंग — सफेद, हल्का नीला, हल्का धूसर।" },
  bathroom: { en: "Light, clean tones — white, pale blue, pale grey.", hi: "हल्के, स्वच्छ रंग — सफेद, हल्का नीला, हल्का धूसर।" },
  store: { en: "Muted, grounded tones — beige, light brown, soft grey.", hi: "मंद, स्थिर रंग — बेज, हल्का भूरा, हल्का धूसर।" },
  staircase: { en: "Light neutrals that keep the stairwell bright — warm white, soft beige.", hi: "हल्के न्यूट्रल रंग जो सीढ़ी को उजला रखें — गर्म सफेद, हल्का बेज।" },
  balcony: { en: "Fresh, airy tones — white, light green, sky blue.", hi: "ताज़ा, हवादार रंग — सफेद, हल्का हरा, आसमानी नीला।" },
  dining: { en: "Appetite-friendly tones — warm yellow, light green, terracotta.", hi: "भूख बढ़ाने वाले रंग — गर्म पीला, हल्का हरा, टेराकोटा।" },
  garage: { en: "Practical neutrals — grey, white, light beige.", hi: "व्यावहारिक न्यूट्रल रंग — धूसर, सफेद, हल्का बेज।" },
  cash_counter: { en: "Prosperity tones — gold, deep green, royal blue accents.", hi: "समृद्धि के रंग — सुनहरा, गहरा हरा, शाही नीले रंग की झलक।" },
  owner_seat: { en: "Confident, grounded tones — maroon, deep brown, mustard.", hi: "आत्मविश्वासी, स्थिर रंग — मरून, गहरा भूरा, सरसों।" },
  stock_area: { en: "Simple, utilitarian tones — grey, white, light beige.", hi: "सरल, उपयोगी रंग — धूसर, सफेद, हल्का बेज।" },
  reception: { en: "Welcoming, bright tones — warm white, light yellow, soft gold.", hi: "स्वागत योग्य, उजले रंग — गर्म सफेद, हल्का पीला, हल्का सुनहरा।" },
  cabin: { en: "Authoritative, calm tones — deep green, navy, warm beige.", hi: "आत्मविश्वासी, शांत रंग — गहरा हरा, नेवी, गर्म बेज।" },
};
