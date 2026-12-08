"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { FileDropzone } from "@/components/FileDropzone";
import { PlanConfirm } from "@/components/PlanConfirm";
import { GridEditor } from "@/components/GridEditor";
import { LiveCompass } from "@/components/LiveCompass";
import { MandalaLoader } from "@/components/MandalaLoader";
import { trackEvent } from "@/lib/analytics/track";
import { openRazorpayCheckout } from "@/lib/payments/useRazorpayCheckout";
import { PACKAGES, formatRupees } from "../../../../config/pricing";
import { BRAND } from "../../../../config/brand";
import type { Plan } from "@/lib/vastu/plan-schema";

type PlanSlot = {
  draftId: string;
  score: number | null;
  afterFixesScore: number | null;
  plan: Plan | null;
  previewUrl: string | null;
};

type SubStep = "upload" | "grid" | "confirm" | "direction";

const MAX_PLANS = 3;

export default function CompareBuildPage() {
  const { lang } = useLanguage();
  const router = useRouter();

  const [slots, setSlots] = useState<PlanSlot[]>([]);
  const [groupId, setGroupId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [subStep, setSubStep] = useState<SubStep>("upload");
  const [uploading, setUploading] = useState(false);
  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);
  const [activePlan, setActivePlan] = useState<Plan | null>(null);
  const [activePreviewUrl, setActivePreviewUrl] = useState<string | null>(null);
  const [suggestGridEditor, setSuggestGridEditor] = useState(false);
  const [comparing, setComparing] = useState(false);
  const [showContact, setShowContact] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function startAddPlan() {
    setAdding(true);
    setSubStep("upload");
    setActiveDraftId(null);
    setActivePlan(null);
    setActivePreviewUrl(null);
  }

  async function handleFile(file: File) {
    setUploading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("mode", "before_buy");
      const res = await fetch("/api/drafts/upload", { method: "POST", body: form });
      if (!res.ok) throw new Error((await res.json()).error ?? "Upload failed");
      const data = await res.json();

      setActiveDraftId(data.draftId);
      setActivePlan(data.plan);
      setActivePreviewUrl(data.previewUrl);
      setSuggestGridEditor(data.suggestGridEditor);
      setSubStep(data.suggestGridEditor ? "grid" : "confirm");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed — try again.");
    } finally {
      setUploading(false);
    }
  }

  async function ensureGroupedDraft(draftId: string): Promise<string> {
    const thisGroupId = groupId ?? draftId;
    if (!groupId) setGroupId(thisGroupId);
    await fetch(`/api/drafts/${draftId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ comparisonGroupId: thisGroupId }),
    });
    return thisGroupId;
  }

  async function onGridDone(gridPlan: Plan) {
    const res = await fetch("/api/drafts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "before_buy" }),
    });
    const data = await res.json();
    await fetch(`/api/drafts/${data.draftId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan: gridPlan, confirmed: true }),
    });
    await ensureGroupedDraft(data.draftId);
    setActiveDraftId(data.draftId);
    setActivePlan(gridPlan);
    setActivePreviewUrl(null);
    setSubStep("direction");
  }

  async function confirmPlan() {
    if (!activeDraftId || !activePlan) return;
    await fetch(`/api/drafts/${activeDraftId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan: activePlan, confirmed: true }),
    });
    await ensureGroupedDraft(activeDraftId);
    setSubStep("direction");
  }

  async function onDirectionSelected(degrees: number, label: string, method: "manual" | "compass") {
    if (!activeDraftId) return;
    await fetch(`/api/drafts/${activeDraftId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ directionDegrees: degrees, directionLabel: label, directionMethod: method, step: "done" }),
    });

    const previewRes = await fetch(`/api/drafts/${activeDraftId}/preview`, { method: "POST" });
    const preview = previewRes.ok ? await previewRes.json() : null;

    setSlots((prev) => [
      ...prev,
      {
        draftId: activeDraftId,
        score: preview?.score ?? null,
        afterFixesScore: preview?.afterFixesScore ?? null,
        plan: activePlan,
        previewUrl: activePreviewUrl,
      },
    ]);
    trackEvent("direction_confirmed", { compareMode: true }, { draftId: activeDraftId });
    setAdding(false);
  }

  function goToCompare() {
    setComparing(true);
  }

  async function submitAndPay(e: React.FormEvent) {
    e.preventDefault();
    const primaryDraftId = slots[0]?.draftId;
    if (!primaryDraftId) return;
    setSubmitting(true);
    setError(null);
    try {
      await fetch(`/api/drafts/${primaryDraftId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contactName: name, contactPhone: phone, contactEmail: email, consentMarketing: true, step: "done" }),
      });

      const orderRes = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draftId: primaryDraftId, packageKey: "complete" }),
      });
      if (!orderRes.ok) throw new Error((await orderRes.json()).error ?? "Could not start checkout");
      const order = await orderRes.json();

      if (order.devMode) {
        await fetch(`/api/orders/${order.orderId}/dev-mark-paid`, { method: "POST" });
        router.push(`/thank-you?order=${order.orderId}`);
        return;
      }

      await openRazorpayCheckout({
        confirmUrl: `/api/orders/${order.orderId}/confirm`,
        razorpayOrderId: order.razorpayOrderId,
        amountPaise: order.amountPaise,
        keyId: order.keyId,
        name: BRAND.name,
        email,
        phone,
        onSuccess: () => router.push(`/thank-you?order=${order.orderId}`),
        onDismiss: () => setSubmitting(false),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong — try again.");
      setSubmitting(false);
    }
  }

  const bestScore = slots.length > 0 ? Math.max(...slots.map((s) => s.afterFixesScore ?? 0)) : 0;

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="mx-auto flex max-w-xl flex-1 flex-col gap-6 px-4 py-10">
        {error ? <p className="rounded-[var(--radius-sm)] bg-alert/10 p-3 text-sm text-alert">{error}</p> : null}

        {!adding && !comparing && (
          <>
            <h1 className="text-center font-display text-2xl text-ink">
              {lang === "hi" ? "अपने प्लान जोड़ें" : "Add your plans"}
            </h1>
            <div className="grid grid-cols-1 gap-3">
              {slots.map((s, i) => (
                <Card key={s.draftId} className="flex items-center justify-between p-4">
                  <span className="font-display text-lg text-ink">
                    {lang === "hi" ? `प्लान ${i + 1}` : `Plan ${i + 1}`}
                  </span>
                  <span className="text-ink-soft">{s.score ?? "—"}</span>
                </Card>
              ))}
              {slots.length < MAX_PLANS ? (
                <button onClick={startAddPlan} className="rounded-[var(--radius-md)] border-2 border-dashed border-gold/40 p-6 text-sm text-ink-soft">
                  + {lang === "hi" ? "एक और प्लान जोड़ें" : "Add another plan"}
                </button>
              ) : null}
            </div>
            <Button onClick={goToCompare} disabled={slots.length < 2}>
              {lang === "hi" ? "अभी compare करें" : "Compare now"}
            </Button>
          </>
        )}

        {adding && (
          <Card className="p-5">
            {subStep === "upload" && (
              <div className="flex flex-col gap-4">
                {uploading ? (
                  <MandalaLoader />
                ) : (
                  <>
                    <FileDropzone onFile={handleFile} uploading={uploading} />
                    <button onClick={() => setSubStep("grid")} className="text-center text-sm text-ink-soft underline">
                      {lang === "hi" ? "या इसे खुद बनाएं" : "Or draw it yourself instead"}
                    </button>
                  </>
                )}
              </div>
            )}
            {subStep === "grid" && (
              <>
                {suggestGridEditor ? (
                  <p className="mb-4 rounded-[var(--radius-sm)] bg-warn/10 p-3 text-sm text-ink">
                    {lang === "hi" ? "हम इसे ठीक से नहीं पढ़ पाए — इसे खुद बनाएं।" : "We couldn't read that clearly — draw it yourself instead."}
                  </p>
                ) : null}
                <GridEditor onDone={onGridDone} />
              </>
            )}
            {subStep === "confirm" && activePlan && activePreviewUrl && (
              <PlanConfirm imageUrl={activePreviewUrl} plan={activePlan} onChange={setActivePlan} onConfirm={confirmPlan} />
            )}
            {subStep === "direction" && <LiveCompass onSelect={onDirectionSelected} />}
          </Card>
        )}

        {comparing && (
          <>
            <h1 className="text-center font-display text-2xl text-ink">
              {lang === "hi" ? "प्लान की तुलना" : "Comparing your plans"}
            </h1>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {slots.map((s, i) => {
                const isBest = (s.afterFixesScore ?? 0) === bestScore;
                return (
                  <Card key={s.draftId} className={`relative p-4 text-center ${isBest ? "border-saffron ring-2 ring-saffron/30" : ""}`}>
                    {isBest ? (
                      <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-saffron px-3 py-1 text-xs font-semibold text-white">
                        {lang === "hi" ? "सर्वश्रेष्ठ" : "Best Vastu"}
                      </span>
                    ) : null}
                    <p className="mb-1 font-display text-lg">{lang === "hi" ? `प्लान ${i + 1}` : `Plan ${i + 1}`}</p>
                    <p className="text-2xl font-semibold">{s.score}</p>
                    <p className="text-xs text-ink-soft">{s.afterFixesScore} {lang === "hi" ? "सुधार के बाद" : "after fixes"}</p>
                  </Card>
                );
              })}
            </div>

            {!showContact ? (
              <Button onClick={() => setShowContact(true)}>
                {lang === "hi" ? "पूरी तुलना रिपोर्ट अनलॉक करें" : "Unlock the full comparison report"}
              </Button>
            ) : (
              <Card className="flex flex-col gap-3 p-6">
                <p className="text-center text-ink-soft">
                  {lang === "hi" ? "Complete रिपोर्ट" : "Complete report"} · {formatRupees(PACKAGES.complete.pricePaise)}
                </p>
                <form onSubmit={submitAndPay} className="flex flex-col gap-3">
                  <input required placeholder={lang === "hi" ? "नाम" : "Name"} value={name} onChange={(e) => setName(e.target.value)} className="rounded-[var(--radius-sm)] border border-gold/30 bg-bg px-4 py-3 text-[16px]" />
                  <input required type="tel" placeholder={lang === "hi" ? "फ़ोन नंबर" : "Phone number"} value={phone} onChange={(e) => setPhone(e.target.value)} className="rounded-[var(--radius-sm)] border border-gold/30 bg-bg px-4 py-3 text-[16px]" />
                  <input type="email" placeholder={lang === "hi" ? "ईमेल (वैकल्पिक)" : "Email (optional)"} value={email} onChange={(e) => setEmail(e.target.value)} className="rounded-[var(--radius-sm)] border border-gold/30 bg-bg px-4 py-3 text-[16px]" />
                  <Button type="submit" disabled={submitting}>
                    {submitting ? "…" : `${lang === "hi" ? "पेमेंट करें" : "Pay"} · ${formatRupees(PACKAGES.complete.pricePaise)}`}
                  </Button>
                </form>
              </Card>
            )}
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
