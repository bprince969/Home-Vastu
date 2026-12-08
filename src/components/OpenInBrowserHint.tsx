"use client";

import { useState } from "react";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { isInAppBrowser } from "@/lib/browser";

/** Only shown after a step actually fails — never forced upfront (§5.2). */
export function OpenInBrowserHint() {
  const { lang } = useLanguage();
  const [copied, setCopied] = useState(false);

  if (!isInAppBrowser()) return null;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard unavailable — the visible URL text is the fallback
    }
  }

  return (
    <div className="rounded-[var(--radius-sm)] border border-warn/40 bg-warn/10 p-3 text-sm text-ink">
      <p className="mb-2">
        {lang === "hi"
          ? "यह ऐप का इन-बिल्ट ब्राउज़र कभी-कभी कुछ चीज़ों पर अटक जाता है। इस लिंक को कॉपी करें और Chrome या Safari में खोलें — आप ठीक वहीं से जारी रख पाएंगे।"
          : "This app's built-in browser can sometimes get stuck. Copy this link and open it in Chrome or Safari — you'll resume right where you left off."}
      </p>
      <button onClick={copyLink} className="rounded-full border border-gold/40 bg-bg px-3 py-1.5 text-sm font-medium">
        {copied ? (lang === "hi" ? "कॉपी हो गया" : "Copied!") : lang === "hi" ? "लिंक कॉपी करें" : "Copy link"}
      </button>
    </div>
  );
}
