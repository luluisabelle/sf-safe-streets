"use client";

import { upload } from "@vercel/blob/client";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { IntersectionAutocomplete } from "@/components/IntersectionAutocomplete";
import { INCIDENT_TYPES, TIME_OF_DAY } from "@/lib/incidentTypes";
import { displayStreetName } from "@/lib/streetName";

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
    <div className="page">
      <h1 className="title">Report a dangerous intersection</h1>
      <p className="mt-6 max-w-2xl text-lg leading-relaxed opacity-80">
        Your name, if you share it, is shown publicly next to this report, since it&apos;s meant
        to carry real weight with other neighbors and with the city. You can also post
        anonymously. Photos and videos are visible to anyone who views this report.
      </p>

      <form onSubmit={handleSubmit} className="mt-10 flex max-w-2xl flex-col gap-6">
        <label className="flex flex-col gap-2 text-sm font-medium">
          Title
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Cars run the stop sign constantly"
            className="field"
          />
        </label>

        <div className="flex flex-col gap-2 text-sm font-medium">
          Intersection / street
          {loadingLocked ? (
            <span className="text-sm opacity-60">Loading intersection…</span>
          ) : locked ? (
            <div className="bg-wash px-3 py-2.5 text-base font-normal">
              {displayStreetName(locked.location_text)}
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

        <label className="flex flex-col gap-2 text-sm font-medium">
          What happened
          <textarea
            required
            rows={5}
            value={story}
            onChange={(e) => setStory(e.target.value)}
            placeholder="Describe what you saw or experienced"
            className="field"
          />
        </label>

        <div className="flex flex-wrap gap-3">
          <label className="flex flex-col gap-2 text-sm font-medium">
            Type of incident
            <select
              value={incidentType}
              onChange={(e) => setIncidentType(e.target.value)}
              className="field"
            >
              <option value="">Not specified</option>
              {INCIDENT_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-2 text-sm font-medium">
            When (optional)
            <input
              type="date"
              value={incidentDate}
              onChange={(e) => setIncidentDate(e.target.value)}
              className="field"
            />
          </label>
          <label className="flex flex-col gap-2 text-sm font-medium">
            Time of day
            <select
              value={timeOfDay}
              onChange={(e) => setTimeOfDay(e.target.value)}
              className="field"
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

        <label className="flex flex-col gap-2 text-sm font-medium">
          Photos or videos (optional)
          <input
            type="file"
            multiple
            accept="image/*,video/*"
            onChange={(e) => setFiles(e.target.files)}
            className="field file:mr-3 file:border-0 file:bg-foreground file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-background"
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
            <label className="flex flex-col gap-2 text-sm font-medium">
              Your name (shown publicly)
              <input
                required={!isAnonymous}
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                className="field"
              />
            </label>

            <label className="flex flex-col gap-2 text-sm font-medium">
              Your email (optional, not shown publicly — only if a volunteer organizing a letter
              wants to follow up with you)
              <input
                type="email"
                value={authorEmail}
                onChange={(e) => setAuthorEmail(e.target.value)}
                className="field"
              />
            </label>
          </>
        )}

        {error && <div className="text-sm text-red-600 dark:text-red-400">{error}</div>}

        <button
          type="submit"
          disabled={submitting || loadingLocked}
          className="btn mt-2 self-start"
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
