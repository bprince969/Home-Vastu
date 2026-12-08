"use client";

import { useState } from "react";

export function PushBroadcastForm({ activeCount, configured }: { activeCount: number; configured: boolean }) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [url, setUrl] = useState("/");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setResult(null);
    const res = await fetch("/api/admin/push/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, body, url }),
    }).catch(() => null);
    setSending(false);
    if (res?.ok) {
      const data = await res.json();
      setResult(`Sent to ${data.sent} of ${data.candidates} subscriber(s).${data.disabled ? ` Removed ${data.disabled} dead token(s).` : ""}`);
      setTitle("");
      setBody("");
    } else {
      const data = await res?.json().catch(() => null);
      setResult(data?.error ?? "Could not send — try again.");
    }
  }

  if (!configured) {
    return (
      <p className="rounded-xl border border-gold/20 bg-amber-50 p-4 text-sm text-ink-soft">
        Firebase Admin isn&apos;t configured yet — set <code>FIREBASE_CLIENT_EMAIL</code> and <code>FIREBASE_PRIVATE_KEY</code> (from the
        service account JSON) to enable sending.
      </p>
    );
  }

  return (
    <form onSubmit={send} className="flex flex-col gap-3">
      <p className="text-sm text-ink-soft">{activeCount} active subscriber(s).</p>
      <input
        required
        placeholder="Title"
        maxLength={80}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="rounded-lg border border-gold/30 px-3 py-2 text-sm"
      />
      <textarea
        required
        placeholder="Body"
        maxLength={200}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={3}
        className="rounded-lg border border-gold/30 px-3 py-2 text-sm"
      />
      <input
        placeholder="Link to open on click (optional, default /)"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        className="rounded-lg border border-gold/30 px-3 py-2 text-sm"
      />
      <button
        type="submit"
        disabled={sending || activeCount === 0}
        className="self-start rounded-full bg-saffron px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {sending ? "Sending…" : "Send now"}
      </button>
      {result ? <p className="text-sm text-ink-soft">{result}</p> : null}
    </form>
  );
}
