/** §5.2 — detects Instagram/Facebook/other in-app webviews so we only suggest "open in browser" when something actually fails. */
export function isInAppBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  return /FBAN|FBAV|Instagram|Line\/|MicroMessenger|Twitter|TikTok/i.test(ua);
}
