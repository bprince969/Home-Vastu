"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { Button } from "./Button";

export function HindiPdfButton({
  slug,
  initialStatus,
  initialDownloadUrl = null,
}: {
  slug: string;
  initialStatus: string | null;
  initialDownloadUrl?: string | null;
}) {
  const { lang } = useLanguage();
  const [status, setStatus] = useState<string | null>(initialStatus);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(initialDownloadUrl);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (status !== "pending") return;
    const interval = setInterval(async () => {
      const res = await fetch(`/api/reports/${slug}/hindi-pdf`);
      if (!res.ok) return;
      const data = await res.json();
      setStatus(data.status);
      setDownloadUrl(data.downloadUrl);
    }, 4000);
    return () => clearInterval(interval);
  }, [status, slug]);

  async function request() {
    setLoading(true);
    const res = await fetch(`/api/reports/${slug}/hindi-pdf`, { method: "POST" });
    const data = await res.json();
    setStatus(data.status);
    setLoading(false);
  }

  if (status === "ready" && downloadUrl) {
    return (
      <a href={downloadUrl} className="text-sm text-saffron underline">
        {lang === "hi" ? "हिंदी पीडीएफ डाउनलोड करें" : "Download Hindi PDF"}
      </a>
    );
  }

  return (
    <Button variant="secondary" onClick={request} disabled={loading || status === "pending"}>
      {status === "pending"
        ? lang === "hi"
          ? "तैयार हो रहा है…"
          : "Preparing…"
        : lang === "hi"
          ? "हिंदी पीडीएफ पाएं"
          : "Get Hindi PDF"}
    </Button>
  );
}
