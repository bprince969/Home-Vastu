"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { FileDropzone } from "@/components/FileDropzone";
import { PlanConfirm } from "@/components/PlanConfirm";
import { GridEditor } from "@/components/GridEditor";
import { LiveCompass } from "@/components/LiveCompass";
import { DirectionDial } from "@/components/DirectionDial";
import { ScorePreview, type PreviewData } from "@/components/ScorePreview";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { PACKAGES, ADDONS, formatRupees, type PackageKey } from "../../../config/pricing";
import { trackEvent } from "@/lib/analytics/track";
import { openRazorpayCheckout } from "@/lib/payments/useRazorpayCheckout";
import { BRAND } from "../../../config/brand";
import { OpenInBrowserHint } from "@/components/OpenInBrowserHint";
import { MandalaLoader } from "@/components/MandalaLoader";
import type { Plan } from "@/lib/vastu/plan-schema";

type Step = "upload" | "grid" | "confirm" | "direction" | "slope" | "preview" | "contact" | "rescore-pay";

const DRAFT_KEY = "vs_draft_id";

function StartPageInner() {
  const { lang, t } = useLanguage();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [step, setStep] = useState<Step>("upload");
  const [draftId, setDraftId] = useState<string | null>(() =>
    typeof window === "undefined" ? null : sessionStorage.getItem(DRAFT_KEY)
  );
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [suggestGridEditor, setSuggestGridEditor] = useState(false);
  const [previewData, setPreviewData] = useState<PreviewData | null>(null);
  const [name, setNameField] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const modeParam = searchParams.get("mode");
  const mode = modeParam === "rented" || modeParam === "business" || modeParam === "plot" ? modeParam : "home";
  const businessMode = mode === "business" || mode === "plot";
  const [packageKey, setPackageKey] = useState<PackageKey>(
    businessMode ? "business" : (searchParams.get("package") as PackageKey) || "complete"
  );
  const rescoreSlug = searchParams.get("rescore");
  const rescorePaidRequired = searchParams.get("rescorePaid") === "1";
  const brokerToken = searchParams.get("broker"); // §14 broker/builder plan — spends a bulk credit instead of paying
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // §12 re-score — seed a fresh draft from the report's frozen plan/direction, skipping upload entirely.
  useEffect(() => {
    if (!rescoreSlug) return;
    (async () => {
      const res = await fetch(`/api/reports/${rescoreSlug}/rescore/start`, { method: "POST" }).catch(() => null);
      if (!res || !res.ok) return;
      const data = await res.json();
      sessionStorage.setItem(DRAFT_KEY, data.draftId);
      setDraftId(data.draftId);
      if (data.plan) setPlan(data.plan);
      // A grid-drawn plan has no photo to overlay, so PlanConfirm can't
      // render — go straight to re-doing the direction instead.
      if (data.previewUrl) {
        setPreviewUrl(data.previewUrl);
        setStep("confirm");
      } else {
        setStep("direction");
      }
    })();
  }, [rescoreSlug]);

  // §5.3 recovery — a reminder email's resume link carries ?draft=<id> so
  // switching apps or coming back later picks up exactly where they left off.
  useEffect(() => {
    const resumeId = searchParams.get("draft");
    if (!resumeId) return;

    (async () => {
      const res = await fetch(`/api/drafts/${resumeId}`).catch(() => null);
      if (!res || !res.ok) return;
      const data = await res.json();
      const d = data.draft;

      sessionStorage.setItem(DRAFT_KEY, d.id);
      setDraftId(d.id);
      if (d.planJson) setPlan(JSON.parse(d.planJson));
      if (data.previewUrl) setPreviewUrl(data.previewUrl);
      setNameField(d.contactName ?? "");
      setPhone(d.contactPhone ?? "");
      setEmail(d.contactEmail ?? "");

      const resumeStep: Step =
        d.step === "done" ? "contact" : d.step === "confirm" || d.step === "direction" || d.step === "contact" ? d.step : "upload";
      setStep(resumeStep);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleFile(file: File) {
    setUploading(true);
    setError(null);
    trackEvent("upload_started");
    try {
      const form = new FormData();
      form.append("file", file);
      if (draftId) form.append("draftId", draftId);
      form.append("mode", mode);
      const utm = sessionStorage.getItem("vs_utm");
      if (utm) form.append("utm", utm);

      const res = await fetch("/api/drafts/upload", { method: "POST", body: form });
      if (!res.ok) throw new Error((await res.json()).error ?? "Upload failed");
      const data = await res.json();

      sessionStorage.setItem(DRAFT_KEY, data.draftId);
      setDraftId(data.draftId);
      setPreviewUrl(data.previewUrl);
      setPlan(data.plan);
      setSuggestGridEditor(data.suggestGridEditor);
      setStep(data.suggestGridEditor ? "grid" : "confirm");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed — try again.");
    } finally {
      setUploading(false);
    }
  }

  async function onGridDone(gridPlan: Plan) {
    const id = draftId ?? (await createBareDraft());
    await fetch(`/api/drafts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan: gridPlan, confirmed: true, step: "direction" }),
    });
    setPlan(gridPlan);
    setPreviewUrl(null);
    setDraftId(id);
    trackEvent("direction_confirmed", { method: "grid" }, { draftId: id });
    setStep("direction");
  }

  async function createBareDraft(): Promise<string> {
    const res = await fetch("/api/drafts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode }),
    });
    const data = await res.json();
    sessionStorage.setItem(DRAFT_KEY, data.draftId);
    return data.draftId;
  }

  async function confirmPlan() {
    if (!draftId || !plan) return;
    await fetch(`/api/drafts/${draftId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan, confirmed: true, step: "direction" }),
    });
    trackEvent("direction_confirmed", { method: "ai" }, { draftId });
    setStep("direction");
  }

  async function onDirectionSelected(degrees: number, label: string, method: "manual" | "compass", stability: "stable" | "unstable") {
    if (!draftId) return;
    await fetch(`/api/drafts/${draftId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ directionDegrees: degrees, directionLabel: label, directionMethod: method, directionStability: stability, step: "contact" }),
    });

    // §4 plot mode — a second compass reading for the ground's slope, before computing the preview.
    if (mode === "plot") {
      setStep("slope");
      return;
    }
    await computePreview();
  }

  async function onSlopeSelected(degrees: number, label: string) {
    if (!draftId) return;
    await fetch(`/api/drafts/${draftId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slopeDirectionDegrees: degrees, slopeDirectionLabel: label }),
    });
    await computePreview();
  }

  async function computePreview() {
    if (!draftId) return;
    const previewRes = await fetch(`/api/drafts/${draftId}/preview`, { method: "POST" });
    if (previewRes.ok) {
      setPreviewData(await previewRes.json());
      trackEvent("score_seen", {}, { draftId });
      setStep("preview");
    } else {
      setStep("contact"); // fall back straight to checkout if preview can't be computed
    }
  }

  async function unlockPreview() {
    if (!rescoreSlug) {
      setStep("contact");
      return;
    }
    if (rescorePaidRequired) {
      setStep("rescore-pay");
      return;
    }
    await finalizeFreeRescore();
  }

  async function finalizeFreeRescore() {
    if (!rescoreSlug || !draftId) return;
    setSubmitting(true);
    const res = await fetch(`/api/reports/${rescoreSlug}/rescore/apply`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ draftId }),
    }).catch(() => null);
    setSubmitting(false);
    if (!res || !res.ok) {
      setError("Could not re-score — try again.");
      return;
    }
    router.push(`/r/${rescoreSlug}`);
  }

  async function payAndRescore() {
    if (!rescoreSlug || !draftId) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/reports/${rescoreSlug}/rescore/order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draftId }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Could not start payment");
      const data = await res.json();

      if (data.devMode) {
        await fetch(`/api/reports/${rescoreSlug}/rescore/dev-mark-paid`, { method: "POST" });
        router.push(`/r/${rescoreSlug}`);
        return;
      }

      await openRazorpayCheckout({
        confirmUrl: `/api/reports/${rescoreSlug}/rescore/confirm`,
        razorpayOrderId: data.razorpayOrderId,
        amountPaise: data.amountPaise,
        keyId: data.keyId,
        name: BRAND.name,
        onSuccess: () => router.push(`/r/${rescoreSlug}`),
        onDismiss: () => setSubmitting(false),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong — try again.");
      setSubmitting(false);
    }
  }

  async function submitAndPay(e: React.FormEvent) {
    e.preventDefault();
    if (!draftId) return;
    setSubmitting(true);
    setError(null);
    try {
      const contactRes = await fetch(`/api/drafts/${draftId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contactName: name, contactPhone: phone, contactEmail: email, consentMarketing: true, step: "done" }),
      });
      if (!contactRes.ok) throw new Error("Could not save your details — check your email address and try again.");
      trackEvent("contact_submitted", {}, { draftId });

      if (brokerToken) {
        const brokerRes = await fetch(`/api/broker/${brokerToken}/orders`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ draftId }),
        });
        const brokerData = await brokerRes.json();
        if (!brokerRes.ok) throw new Error(brokerData.error ?? "Could not generate the report");
        router.push(`/r/${brokerData.slug}`);
        return;
      }

      const referralCode = document.cookie.match(/(?:^|; )vs_ref=([^;]+)/)?.[1];
      const orderRes = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draftId, packageKey, referralCode: referralCode ? decodeURIComponent(referralCode) : undefined }),
      });
      if (!orderRes.ok) throw new Error((await orderRes.json()).error ?? "Could not start checkout");
      const order = await orderRes.json();

      trackEvent("checkout_started", { packageKey, amountPaise: order.amountPaise }, { draftId, orderId: order.orderId });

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

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="mx-auto flex max-w-xl flex-1 flex-col gap-6 px-4 py-10">
        <StepIndicator step={step} />

        {error ? (
          <div className="flex flex-col gap-3">
            <p className="rounded-[var(--radius-sm)] bg-alert/10 p-3 text-sm text-alert">{error}</p>
            <OpenInBrowserHint />
          </div>
        ) : null}

        {step === "upload" && (
          <div className="flex flex-col gap-4">
            {uploading ? (
              <MandalaLoader />
            ) : (
              <>
                <FileDropzone onFile={handleFile} uploading={uploading} />
                <button onClick={() => setStep("grid")} className="text-center text-sm text-ink-soft underline">
                  {lang === "hi" ? "या इसे खुद बनाएं" : "Or draw it yourself instead"}
                </button>
              </>
            )}
          </div>
        )}

        {step === "grid" && (
          <Card className="p-5">
            {suggestGridEditor ? (
              <p className="mb-4 rounded-[var(--radius-sm)] bg-warn/10 p-3 text-sm text-ink">
                {lang === "hi"
                  ? "हम आपका प्लान ठीक से नहीं पढ़ पाए — इसे खुद बनाएं, यह आसान है।"
                  : "We couldn't read that plan clearly — draw it yourself instead, it's quick."}
              </p>
            ) : null}
            <GridEditor onDone={onGridDone} allowEmptyRooms={mode === "plot"} />
          </Card>
        )}

        {step === "confirm" && plan && previewUrl && (
          <Card className="p-5">
            <PlanConfirm imageUrl={previewUrl} plan={plan} onChange={setPlan} onConfirm={confirmPlan} />
            <button onClick={() => setStep("grid")} className="mt-4 w-full text-center text-sm text-ink-soft underline">
              {lang === "hi" ? "इसके बजाय खुद बनाएं" : "Draw it yourself instead"}
            </button>
          </Card>
        )}

        {step === "direction" && (
          <Card className="p-2">
            {mode === "plot" ? (
              <p className="px-4 pt-4 text-center text-sm text-ink-soft">
                {lang === "hi" ? "सड़क आपके प्लॉट की किस दिशा में है?" : "Which side of your plot does the road face?"}
              </p>
            ) : null}
            <LiveCompass onSelect={onDirectionSelected} />
          </Card>
        )}

        {step === "slope" && (
          <Card className="flex flex-col items-center gap-4 p-6">
            <p className="text-center text-sm text-ink-soft">
              {lang === "hi"
                ? "ज़मीन किस दिशा में ढलान वाली है? (जहां बारिश का पानी बहता है)"
                : "Which way does the ground slope? (the direction rainwater flows)"}
            </p>
            <DirectionDial onSelect={onSlopeSelected} />
          </Card>
        )}

        {step === "preview" && previewData && (
          <Card className="p-6">
            <ScorePreview data={previewData} onUnlock={unlockPreview} />
          </Card>
        )}

        {step === "contact" && (
          <Card className="flex flex-col gap-5 p-6">
            <div>
              <h2 className="mb-3 font-display text-xl text-ink">
                {brokerToken
                  ? lang === "hi"
                    ? "रिपोर्ट बनाएं"
                    : "Generate report"
                  : businessMode
                    ? lang === "hi"
                      ? "Business / Plot रिपोर्ट"
                      : "Business / Plot report"
                    : lang === "hi"
                      ? "अपनी रिपोर्ट चुनें"
                      : "Choose your report"}
              </h2>
              {brokerToken ? (
                <div className="rounded-[var(--radius-sm)] border border-saffron bg-saffron/10 p-4">
                  <p className="font-display text-lg text-ink">{lang === "hi" ? PACKAGES.complete.labelHi : PACKAGES.complete.labelEn}</p>
                  <p className="text-ink-soft">{lang === "hi" ? "1 क्रेडिट का उपयोग होगा" : "Uses 1 credit from your account"}</p>
                </div>
              ) : businessMode ? (
                <div className="rounded-[var(--radius-sm)] border border-saffron bg-saffron/10 p-4">
                  <p className="font-display text-lg text-ink">{lang === "hi" ? PACKAGES.business.labelHi : PACKAGES.business.labelEn}</p>
                  <p className="text-ink-soft">₹{Math.round(PACKAGES.business.pricePaise / 100)}</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {(["home", "complete"] as const).map((k) => {
                    const pkg = PACKAGES[k];
                    const isSelected = packageKey === k;
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setPackageKey(k)}
                        className={`rounded-[var(--radius-sm)] border p-4 text-left transition-colors ${
                          isSelected ? "border-saffron bg-saffron/10" : "border-gold/30"
                        }`}
                      >
                        <p className="font-display text-lg text-ink">{lang === "hi" ? pkg.labelHi : pkg.labelEn}</p>
                        <p className="text-ink-soft">₹{Math.round(pkg.pricePaise / 100)}</p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <form onSubmit={submitAndPay} className="flex flex-col gap-3">
              <input
                required
                placeholder={lang === "hi" ? "नाम" : "Name"}
                value={name}
                onChange={(e) => setNameField(e.target.value)}
                className="rounded-[var(--radius-sm)] border border-gold/30 bg-bg px-4 py-3 text-[16px]"
              />
              <input
                required
                type="tel"
                placeholder={lang === "hi" ? "फ़ोन नंबर" : "Phone number"}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="rounded-[var(--radius-sm)] border border-gold/30 bg-bg px-4 py-3 text-[16px]"
              />
              <input
                type="email"
                placeholder={lang === "hi" ? "ईमेल (वैकल्पिक)" : "Email (optional)"}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="rounded-[var(--radius-sm)] border border-gold/30 bg-bg px-4 py-3 text-[16px]"
              />
              <Button type="submit" disabled={submitting}>
                {submitting
                  ? lang === "hi"
                    ? "प्रतीक्षा करें…"
                    : "Please wait…"
                  : brokerToken
                    ? lang === "hi"
                      ? "रिपोर्ट बनाएं (1 क्रेडिट)"
                      : "Generate report (1 credit)"
                    : `${lang === "hi" ? "पेमेंट करें" : "Pay"} · ₹${Math.round(PACKAGES[packageKey].pricePaise / 100)}`}
              </Button>
              {!brokerToken ? <p className="text-center text-xs text-ink-soft">{t("pricing", "moneyBack")}</p> : null}
            </form>
          </Card>
        )}

        {step === "rescore-pay" && (
          <Card className="flex flex-col gap-4 p-6 text-center">
            <h2 className="font-display text-xl text-ink">
              {lang === "hi" ? "फिर से स्कोर करने के लिए भुगतान करें" : "Pay to re-score"}
            </h2>
            <p className="text-sm text-ink-soft">
              {lang === "hi"
                ? "आपकी रिपोर्ट नए प्लान/दिशा के साथ उसी लिंक पर अपडेट हो जाएगी।"
                : "Your report updates in place at the same link with the new plan/direction."}
            </p>
            <Button onClick={payAndRescore} disabled={submitting}>
              {submitting ? "…" : `${lang === "hi" ? "भुगतान करें" : "Pay"} · ${formatRupees(ADDONS.rescore.pricePaise)}`}
            </Button>
          </Card>
        )}
      </main>
      <Footer />
    </div>
  );
}

function StepIndicator({ step }: { step: Step }) {
  const steps: Step[] = ["upload", "confirm", "direction", "preview", "contact"];
  const index =
    step === "grid"
      ? 1
      : step === "slope"
        ? steps.indexOf("direction")
        : step === "rescore-pay"
          ? steps.length - 1
          : steps.indexOf(step);
  return (
    <div className="flex items-center justify-center gap-2">
      {steps.map((s, i) => (
        <span key={s} className={`h-1.5 w-8 rounded-full ${index >= i ? "bg-saffron" : "bg-gold/20"}`} />
      ))}
    </div>
  );
}

export default function StartPage() {
  return (
    <Suspense>
      <StartPageInner />
    </Suspense>
  );
}
