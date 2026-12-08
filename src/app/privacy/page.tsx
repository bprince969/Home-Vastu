import { BRAND } from "../../../config/brand";

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-16 text-ink">
      <h1 className="mb-4 font-display text-3xl">Privacy policy</h1>
      <p className="mb-4 text-ink-soft">
        {BRAND.name} never asks for your home address. Photos you upload have their location data (EXIF/GPS)
        removed automatically before storage. You can request deletion of your plan and report at any time by
        writing to {BRAND.supportEmail} — we delete unpaid drafts and uploads automatically after 30 days.
      </p>
      <p className="text-ink-soft">TODO: full DPDP-compliant privacy policy before public launch.</p>
    </main>
  );
}
