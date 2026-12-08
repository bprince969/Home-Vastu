"use client";

import { useRef, useState } from "react";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { Button } from "./Button";

export function FileDropzone({
  onFile,
  uploading,
}: {
  onFile: (file: File) => void;
  uploading: boolean;
}) {
  const { lang } = useLanguage();
  const cameraInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  function handleFiles(files: FileList | null) {
    const file = files?.[0];
    if (file) onFile(file);
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        handleFiles(e.dataTransfer.files);
      }}
      className={`flex flex-col items-center gap-4 rounded-[var(--radius-md)] border-2 border-dashed p-8 text-center transition-colors ${
        dragOver ? "border-saffron bg-saffron/5" : "border-gold/40"
      }`}
    >
      <p className="text-[17px] text-ink">
        {lang === "hi"
          ? "अपने फ्लोर प्लान की फोटो या पीडीएफ अपलोड करें"
          : "Upload a photo or PDF of your floor plan"}
      </p>
      <p className="text-sm text-ink-soft">
        {lang === "hi" ? "पूरा प्लान फ्रेम में, सपाट और अच्छी रोशनी में" : "Whole plan in frame, flat and in good light"}
      </p>
      <div className="flex gap-3">
        <Button type="button" disabled={uploading} onClick={() => cameraInput.current?.click()}>
          {uploading ? (lang === "hi" ? "अपलोड हो रहा है…" : "Uploading…") : lang === "hi" ? "कैमरा" : "Camera"}
        </Button>
        <Button type="button" variant="secondary" disabled={uploading} onClick={() => galleryInput.current?.click()}>
          {lang === "hi" ? "गैलरी / PDF" : "Gallery / PDF"}
        </Button>
      </div>
      <input
        ref={cameraInput}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
      <input
        ref={galleryInput}
        type="file"
        accept="image/*,application/pdf"
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
    </div>
  );
}
