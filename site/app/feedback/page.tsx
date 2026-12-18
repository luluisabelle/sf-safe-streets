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
    <div className="page">
      <h1 className="title">Send feedback</h1>
      <p className="mt-6 max-w-2xl text-lg leading-relaxed opacity-80">
        Bug, confusing data, a feature idea, or just a thought on the project — this goes
        straight to my inbox, nowhere else. Name and email are optional; leave them blank to send
        anonymously. If you do share an email, I can reply directly.
      </p>

      {sent ? (
        <p className="mt-10 max-w-2xl bg-wash p-6">
          Thanks — that&apos;s on its way.{" "}
          <button type="button" onClick={() => setSent(false)} className="underline">
            Send another
          </button>
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="mt-10 flex max-w-2xl flex-col gap-6">
          <textarea
            required
            rows={6}
            maxLength={5000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="What's on your mind?"
            aria-label="Your feedback"
            className="field"
          />
          <label className="flex flex-col gap-2 text-sm font-medium">
            Your name (optional)
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="field"
            />
          </label>
          <label className="flex flex-col gap-2 text-sm font-medium">
            Your email (optional, only if you want a reply)
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="field"
            />
          </label>

          {error && <div role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</div>}

          <button
            type="submit"
            disabled={submitting || !message.trim()}
            className="mt-2 self-start btn"
          >
            {submitting ? "Sending…" : "Send feedback"}
          </button>
        </form>
      )}
    </div>
  );
}
