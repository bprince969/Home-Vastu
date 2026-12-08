"use client";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

const CHECKOUT_SRC = "https://checkout.razorpay.com/v1/checkout.js";

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const script = document.createElement("script");
    script.src = src;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Razorpay checkout"));
    document.body.appendChild(script);
  });
}

export async function openRazorpayCheckout(params: {
  /** Where the checkout success handler POSTs the payment response for server-side verification. */
  confirmUrl: string;
  razorpayOrderId: string;
  amountPaise: number;
  keyId: string | null;
  name: string;
  email?: string;
  phone?: string;
  onSuccess: () => void;
  onDismiss: () => void;
}) {
  await loadScript(CHECKOUT_SRC);
  if (!window.Razorpay || !params.keyId) {
    throw new Error("Razorpay is not configured");
  }

  const rzp = new window.Razorpay({
    key: params.keyId,
    amount: params.amountPaise,
    currency: "INR",
    name: params.name,
    order_id: params.razorpayOrderId,
    prefill: { email: params.email, contact: params.phone },
    method: { upi: true, card: true, netbanking: true, wallet: false },
    handler: async (response: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }) => {
      await fetch(params.confirmUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(response),
      }).catch(() => {});
      params.onSuccess();
    },
    modal: { ondismiss: params.onDismiss },
  });
  rzp.open();
}
