"use client";

import { useState } from "react";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { Button } from "./Button";

/** §5.2 — if a direct PDF download doesn't work in an in-app browser, offer to email it instead. */
export function ReportDownloadRow({ slug, pdfUrl }: { slug: string; pdfUrl: string | null }) {
  const { lang } = useLanguage();
  const [emailSent, setEmailSent] = useState(false);
  const [sending, setSending] = useState(false);

  async function emailMe() {
    setSending(true);
    await fetch(`/api/reports/${slug}/email-me`, { method: "POST" }).catch(() => {});
    setSending(false);
    setEmailSent(true);
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      {pdfUrl ? (
        <a href={pdfUrl} target="_blank" rel="noreferrer" className="text-sm font-medium text-saffron underline">
          {lang === "hi" ? "पीडीएफ डाउनलोड करें" : "Download PDF"}
        </a>
      ) : (
        <p className="text-sm text-ink-soft">{lang === "hi" ? "पीडीएफ तैयार हो रहा है…" : "PDF is still being prepared…"}</p>
      )}
      {emailSent ? (
        <span className="text-sm text-good">{lang === "hi" ? "ईमेल भेज दिया गया" : "Emailed!"}</span>
      ) : (
        <Button variant="ghost" onClick={emailMe} disabled={sending}>
          {lang === "hi" ? "डाउनलोड नहीं हो रहा? मुझे ईमेल करें" : "Download not working? Email it to me"}
        </Button>
      )}
    </div>
  );
}
