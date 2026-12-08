export const EVENT_NAMES = [
  "landing_view",
  "upload_started",
  "direction_confirmed",
  "contact_submitted",
  "score_seen",
  "checkout_started",
  "purchase",
  "upsell_accepted",
  "share_card_created",
] as const;

export type EventName = (typeof EVENT_NAMES)[number];

/** Maps our own event names to the vendor events the funnel needs for retargeting/CAPI. */
export const META_EVENT_MAP: Partial<Record<EventName, string>> = {
  landing_view: "ViewContent",
  checkout_started: "InitiateCheckout",
  purchase: "Purchase",
};
