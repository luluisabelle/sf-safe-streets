"use client";

import { upload } from "@vercel/blob/client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SF_NEIGHBORHOODS } from "@/lib/crashTools";

export default function NewReportPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [locationText, setLocationText] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [story, setStory] = useState("");
  const [authorName, setAuthorName] = useState("");
  const [authorEmail, setAuthorEmail] = useState("");
  const [files, setFiles] = useState<FileList | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const media: { url: string; media_type: string }[] = [];
      for (const file of Array.from(files ?? [])) {
        const blob = await upload(file.name, file, {
          access: "public",
          handleUploadUrl: "/api/upload",
        });
        media.push({ url: blob.url, media_type: file.type.startsWith("video") ? "video" : "photo" });
      }

      const resp = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          location_text: locationText,
          neighborhood: neighborhood || null,
          story,
          author_name: authorName,
          author_email: authorEmail || null,
          media,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error ?? "Failed to submit report");

      router.push(`/board/${data.report.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <h1 className="text-2xl font-semibold">Report a dangerous intersection</h1>
      <p className="mt-2 text-sm opacity-70">
        Your name is shown publicly next to this report, since it&apos;s meant to carry real weight
        with other neighbors and with the city. Photos and videos are visible to anyone who views
        this report.
      </p>

      <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm">
          Title
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Cars run the stop sign constantly"
            className="rounded-md border border-black/10 bg-transparent px-3 py-2 dark:border-white/20"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm">
          Intersection / street
          <input
            required
            value={locationText}
            onChange={(e) => setLocationText(e.target.value)}
            placeholder="e.g. 16th St & Mission St"
            className="rounded-md border border-black/10 bg-transparent px-3 py-2 dark:border-white/20"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm">
          Neighborhood (optional, helps cross-reference official data)
          <select
            value={neighborhood}
            onChange={(e) => setNeighborhood(e.target.value)}
            className="rounded-md border border-black/10 bg-transparent px-3 py-2 dark:border-white/20"
          >
            <option value="">Not sure / skip</option>
            {[...SF_NEIGHBORHOODS].sort().map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-sm">
          What happened
          <textarea
            required
            rows={5}
            value={story}
            onChange={(e) => setStory(e.target.value)}
            placeholder="Describe what you saw or experienced"
            className="rounded-md border border-black/10 bg-transparent px-3 py-2 dark:border-white/20"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm">
          Photos or videos (optional)
          <input
            type="file"
            multiple
            accept="image/*,video/*"
            onChange={(e) => setFiles(e.target.files)}
            className="rounded-md border border-black/10 bg-transparent px-3 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-foreground file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-background dark:border-white/20"
          />
          {files && files.length > 0 && (
            <span className="text-xs opacity-60">
              {files.length} file{files.length === 1 ? "" : "s"} selected
            </span>
          )}
        </label>

        <label className="flex flex-col gap-1 text-sm">
          Your name (shown publicly)
          <input
            required
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
            className="rounded-md border border-black/10 bg-transparent px-3 py-2 dark:border-white/20"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm">
          Your email (optional, not shown publicly — only if a volunteer organizing a letter wants
          to follow up with you)
          <input
            type="email"
            value={authorEmail}
            onChange={(e) => setAuthorEmail(e.target.value)}
            className="rounded-md border border-black/10 bg-transparent px-3 py-2 dark:border-white/20"
          />
        </label>

        {error && <div className="text-sm text-red-600 dark:text-red-400">{error}</div>}

        <button
          type="submit"
          disabled={submitting}
          className="mt-2 rounded-md bg-foreground px-4 py-2 font-medium text-background disabled:opacity-50"
        >
          {submitting ? "Submitting…" : "Submit report"}
        </button>
      </form>
    </div>
  );
}
