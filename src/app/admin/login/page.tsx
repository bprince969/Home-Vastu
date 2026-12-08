"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function LoginInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    setLoading(false);
    if (!res.ok) {
      setError((await res.json()).error ?? "Login failed");
      return;
    }
    router.push(searchParams.get("next") || "/admin");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f6f3ee]">
      <form onSubmit={submit} className="flex w-full max-w-sm flex-col gap-3 rounded-2xl border border-gold/30 bg-white p-8">
        <h1 className="mb-2 text-xl font-semibold">Admin login</h1>
        {error ? <p className="text-sm text-alert">{error}</p> : null}
        <input
          type="password"
          required
          autoFocus
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="rounded-lg border border-gold/30 px-3 py-2"
        />
        <button disabled={loading} className="rounded-lg bg-saffron px-3 py-2 font-medium text-white disabled:opacity-50">
          {loading ? "Checking…" : "Log in"}
        </button>
        <p className="text-xs text-ink-soft">TODO: add real 2FA before taking real payments at scale.</p>
      </form>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense>
      <LoginInner />
    </Suspense>
  );
}
