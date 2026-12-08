import { BRAND } from "../../../config/brand";

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-16 text-ink">
      <h1 className="mb-4 font-display text-3xl">Terms</h1>
      <p className="mb-4 text-ink-soft">
        {BRAND.name} provides traditional Vastu guidance for informational purposes only. It is not a medical,
        financial, legal or astrological prediction. We offer a 7-day money-back promise if your plan can&apos;t be
        read or you&apos;re unhappy with your report.
      </p>
      <p className="text-ink-soft">TODO: full terms before public launch.</p>
    </main>
  );
}
