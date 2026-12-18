"use client";

import { useState } from "react";

export default function FeedbackPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const resp = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name || null, email: email || null, message }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error ?? "Failed to send feedback");
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <h1 className="text-2xl font-semibold">Send feedback</h1>
      <p className="mt-2 text-sm opacity-70">
        Bug, confusing data, a feature idea, or just a thought on the project -- this goes
        straight to my inbox, nowhere else. Name and email are optional; leave them blank to send
        anonymously. If you do share an email, I can reply directly.
      </p>

      {sent ? (
        <p className="mt-8 rounded-md border border-black/10 p-4 text-sm dark:border-white/20">
          Thanks -- that&apos;s on its way.{" "}
          <button type="button" onClick={() => setSent(false)} className="underline">
            Send another
          </button>
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4">
          <textarea
            required
            rows={6}
            maxLength={5000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="What's on your mind?"
            className="rounded-md border border-black/10 bg-transparent px-3 py-2 text-sm dark:border-white/20"
          />
          <label className="flex flex-col gap-1 text-sm">
            Your name (optional)
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-md border border-black/10 bg-transparent px-3 py-2 dark:border-white/20"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Your email (optional, only if you want a reply)
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-md border border-black/10 bg-transparent px-3 py-2 dark:border-white/20"
            />
          </label>

          {error && <div className="text-sm text-red-600 dark:text-red-400">{error}</div>}

          <button
            type="submit"
            disabled={submitting || !message.trim()}
            className="mt-2 self-start rounded-md bg-foreground px-4 py-2 font-medium text-background disabled:opacity-50"
          >
            {submitting ? "Sending…" : "Send feedback"}
          </button>
        </form>
      )}
    </div>
  );
}
