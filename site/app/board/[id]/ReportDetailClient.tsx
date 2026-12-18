"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface Experience {
  id: number;
  author_name: string;
  body: string;
  near_miss: boolean;
  created_at: string;
}

export function ExperiencesSection({
  intersectionId,
  initialExperiences,
}: {
  intersectionId: number;
  initialExperiences: Experience[];
}) {
  const [experiences, setExperiences] = useState(initialExperiences);
  const nearMissCount = experiences.filter((e) => e.near_miss).length;

  return (
    <>
      <h2 className="mt-10 text-lg font-semibold">
        {experiences.length} neighbor{experiences.length === 1 ? "" : "s"} reported experiences here
        {nearMissCount > 0 ? ` (${nearMissCount} near-miss)` : ""}
      </h2>
      <p className="mt-1 text-xs opacity-50">
        Self-reported by neighbors — not verified official data, and kept clearly separate from it.
      </p>

      <div className="mt-4 space-y-3">
        {experiences.map((e) => (
          <div key={e.id} className="rounded-md border border-black/10 p-3 text-sm dark:border-white/20">
            <div className="font-medium">
              {e.author_name}
              {e.near_miss && (
                <span className="ml-2 rounded-full bg-accent/10 px-2 py-0.5 text-xs text-accent">near-miss</span>
              )}
            </div>
            <p className="mt-1 opacity-80">{e.body}</p>
          </div>
        ))}
      </div>

      <ExperienceForm intersectionId={intersectionId} onAdded={(e) => setExperiences((prev) => [...prev, e])} />
    </>
  );
}

function ExperienceForm({ intersectionId, onAdded }: { intersectionId: number; onAdded: (e: Experience) => void }) {
  const [authorName, setAuthorName] = useState("");
  const [body, setBody] = useState("");
  const [nearMiss, setNearMiss] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const resp = await fetch(`/api/intersections/${intersectionId}/experiences`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ author_name: authorName, body, near_miss: nearMiss }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error ?? "Failed to add experience");
      onAdded(data.experience);
      setAuthorName("");
      setBody("");
      setNearMiss(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3 rounded-md border border-black/10 p-4 dark:border-white/20">
      <div className="text-sm font-medium">Add your own experience with this intersection</div>
      <textarea
        required
        rows={3}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="What did you see or experience here?"
        className="rounded-md border border-black/10 bg-transparent px-3 py-2 text-sm dark:border-white/20"
      />
      <label className="flex items-center gap-2 text-sm opacity-80">
        <input type="checkbox" checked={nearMiss} onChange={(e) => setNearMiss(e.target.checked)} />
        This was a near-miss (no one was hit, but it was close)
      </label>
      <input
        required
        value={authorName}
        onChange={(e) => setAuthorName(e.target.value)}
        placeholder="Your name (shown publicly)"
        className="rounded-md border border-black/10 bg-transparent px-3 py-2 text-sm dark:border-white/20"
      />
      {error && <div className="text-sm text-red-600 dark:text-red-400">{error}</div>}
      <button
        type="submit"
        disabled={submitting}
        className="self-start rounded-md bg-foreground px-3 py-1.5 text-sm font-medium text-background disabled:opacity-50"
      >
        {submitting ? "Adding…" : "Add my experience"}
      </button>
    </form>
  );
}

export function LetterDrafter({ intersectionId }: { intersectionId: number }) {
  const [consent, setConsent] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDraft() {
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch(`/api/intersections/${intersectionId}/letter`, { method: "POST" });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error ?? "Failed to draft letter");
      setDraft(data.draft);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-6 rounded-md border border-black/10 p-4 dark:border-white/20">
      <div className="font-medium">Draft a letter to a city official about this intersection</div>
      <p className="mt-1 text-sm opacity-70">
        Combines the official DataSF crash record for this location with the neighbor experiences
        reported here, clearly labeled as two separate kinds of evidence. Nothing is sent
        automatically — you review, edit, and send it yourself.
      </p>

      {!draft && (
        <>
          <label className="mt-3 flex items-start gap-2 text-sm opacity-80">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5"
            />
            I understand this draft will reference all reports and experiences above, and that
            I&apos;m responsible for reviewing, personalizing, and sending it myself if I choose to.
          </label>
          <button
            onClick={handleDraft}
            disabled={!consent || loading}
            className="mt-3 rounded-md bg-foreground px-3 py-1.5 text-sm font-medium text-background disabled:opacity-50"
          >
            {loading ? "Drafting…" : "Draft the letter"}
          </button>
        </>
      )}

      {error && <div className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</div>}

      {draft && (
        <div className="mt-4">
          <div className="prose prose-sm prose-neutral dark:prose-invert max-w-none rounded-md bg-black/5 p-4 dark:bg-white/5">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{draft}</ReactMarkdown>
          </div>
          <button
            onClick={() => navigator.clipboard.writeText(draft)}
            className="mt-2 rounded-md border border-black/10 px-3 py-1.5 text-sm font-medium dark:border-white/20"
          >
            Copy to clipboard
          </button>
        </div>
      )}
    </div>
  );
}
