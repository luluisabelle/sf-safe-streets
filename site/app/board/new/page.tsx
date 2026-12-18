"use client";

import { upload } from "@vercel/blob/client";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { IntersectionAutocomplete } from "@/components/IntersectionAutocomplete";
import { INCIDENT_TYPES, TIME_OF_DAY } from "@/lib/incidentTypes";

interface LockedIntersection {
  id: number;
  location_text: string;
  neighborhood: string | null;
}

function NewReportForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const presetIntersectionId = searchParams.get("intersection");

  const [locked, setLocked] = useState<LockedIntersection | null>(null);
  const [loadingLocked, setLoadingLocked] = useState(Boolean(presetIntersectionId));
  const [title, setTitle] = useState("");
  const [locationText, setLocationText] = useState("");
  const [neighborhood, setNeighborhood] = useState<string | null>(null);
  const [lat, setLat] = useState<number | null>(null);
  const [lon, setLon] = useState<number | null>(null);
  const [story, setStory] = useState("");
  const [incidentType, setIncidentType] = useState("");
  const [incidentDate, setIncidentDate] = useState("");
  const [timeOfDay, setTimeOfDay] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [authorName, setAuthorName] = useState("");
  const [authorEmail, setAuthorEmail] = useState("");
  const [files, setFiles] = useState<FileList | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!presetIntersectionId) return;
    (async () => {
      try {
        const resp = await fetch(`/api/intersections/${presetIntersectionId}`);
        const data = await resp.json();
        if (resp.ok) setLocked(data.intersection);
      } finally {
        setLoadingLocked(false);
      }
    })();
  }, [presetIntersectionId]);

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
          intersection_id: locked?.id ?? null,
          title,
          location_text: locked ? locked.location_text : locationText,
          neighborhood: locked ? locked.neighborhood : neighborhood,
          lat,
          lon,
          story,
          incident_type: incidentType || null,
          incident_date: incidentDate || null,
          time_of_day: timeOfDay || null,
          author_name: isAnonymous ? "Anonymous" : authorName,
          author_email: isAnonymous ? null : authorEmail || null,
          media,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error ?? "Failed to submit report");

      router.push(`/board/${data.intersection.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <h1 className="text-2xl font-semibold">Report a dangerous intersection</h1>
      <p className="mt-2 text-sm opacity-70">
        Your name, if you share it, is shown publicly next to this report, since it&apos;s meant
        to carry real weight with other neighbors and with the city. You can also post
        anonymously. Photos and videos are visible to anyone who views this report.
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

        <div className="flex flex-col gap-1 text-sm">
          Intersection / street
          {loadingLocked ? (
            <span className="text-sm opacity-60">Loading intersection…</span>
          ) : locked ? (
            <div className="rounded-md border border-black/10 bg-black/5 px-3 py-2 text-sm dark:border-white/20 dark:bg-white/5">
              {locked.location_text}
              {locked.neighborhood ? ` · ${locked.neighborhood}` : ""}
            </div>
          ) : (
            <>
              <IntersectionAutocomplete
                value={locationText}
                onChange={(text) => {
                  setLocationText(text);
                  // Free-typing after picking a suggestion invalidates the
                  // auto-detected neighborhood/coordinates -- don't keep stale ones.
                  setNeighborhood(null);
                  setLat(null);
                  setLon(null);
                }}
                onSelect={(s) => {
                  setLocationText(s.location);
                  setNeighborhood(s.neighborhood);
                  setLat(s.lat);
                  setLon(s.lon);
                }}
              />
              {neighborhood && <span className="text-xs opacity-60">Neighborhood: {neighborhood}</span>}
            </>
          )}
        </div>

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

        <div className="flex flex-wrap gap-3">
          <label className="flex flex-col gap-1 text-sm">
            Type of incident
            <select
              value={incidentType}
              onChange={(e) => setIncidentType(e.target.value)}
              className="rounded-md border border-black/10 bg-transparent px-2 py-1.5 dark:border-white/20"
            >
              <option value="">Not specified</option>
              {INCIDENT_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            When (optional)
            <input
              type="date"
              value={incidentDate}
              onChange={(e) => setIncidentDate(e.target.value)}
              className="rounded-md border border-black/10 bg-transparent px-2 py-1.5 dark:border-white/20"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Time of day
            <select
              value={timeOfDay}
              onChange={(e) => setTimeOfDay(e.target.value)}
              className="rounded-md border border-black/10 bg-transparent px-2 py-1.5 dark:border-white/20"
            >
              <option value="">Not specified</option>
              {TIME_OF_DAY.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
        </div>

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

        <label className="flex items-center gap-2 text-sm opacity-80">
          <input type="checkbox" checked={isAnonymous} onChange={(e) => setIsAnonymous(e.target.checked)} />
          Post anonymously (don&apos;t share my name or email)
        </label>

        {!isAnonymous && (
          <>
            <label className="flex flex-col gap-1 text-sm">
              Your name (shown publicly)
              <input
                required={!isAnonymous}
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                className="rounded-md border border-black/10 bg-transparent px-3 py-2 dark:border-white/20"
              />
            </label>

            <label className="flex flex-col gap-1 text-sm">
              Your email (optional, not shown publicly — only if a volunteer organizing a letter
              wants to follow up with you)
              <input
                type="email"
                value={authorEmail}
                onChange={(e) => setAuthorEmail(e.target.value)}
                className="rounded-md border border-black/10 bg-transparent px-3 py-2 dark:border-white/20"
              />
            </label>
          </>
        )}

        {error && <div className="text-sm text-red-600 dark:text-red-400">{error}</div>}

        <button
          type="submit"
          disabled={submitting || loadingLocked}
          className="mt-2 rounded-md bg-foreground px-4 py-2 font-medium text-background disabled:opacity-50"
        >
          {submitting ? "Submitting…" : "Submit report"}
        </button>
      </form>
    </div>
  );
}

export default function NewReportPage() {
  return (
    <Suspense>
      <NewReportForm />
    </Suspense>
  );
}
