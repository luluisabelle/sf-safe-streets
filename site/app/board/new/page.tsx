"use client";

import { upload } from "@vercel/blob/client";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { IntersectionAutocomplete } from "@/components/IntersectionAutocomplete";
import { CONTRIBUTING_FACTORS, OUTCOMES, TIME_OF_DAY } from "@/lib/incidentTypes";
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
  const [outcome, setOutcome] = useState("");
  const [contributingFactor, setContributingFactor] = useState("");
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
          outcome,
          contributing_factor: contributingFactor || null,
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

      <form onSubmit={handleSubmit}>
        <section className="section">
          <h2 className="heading">The problem</h2>
          <div className="flex min-w-0 flex-col gap-6">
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
                <div>
                  <p className="heading">{displayStreetName(locked.location_text)}</p>
                  {locked.neighborhood && (
                    <p className="mt-1 font-normal">{locked.neighborhood}</p>
                  )}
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
                  {neighborhood && <span className="text-xs opacity-70">Neighborhood: {neighborhood}</span>}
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
          </div>
        </section>

        <section className="section">
          <h2 className="heading">The details</h2>
          <div className="flex min-w-0 flex-col gap-6">
            <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-4">
              <label className="flex min-w-0 flex-col gap-2 text-sm font-medium">
                Type of report
                <select
                  required
                  value={outcome}
                  onChange={(e) => setOutcome(e.target.value)}
                  className="field w-full"
                >
                  <option value="" disabled>
                    Choose one
                  </option>
                  {OUTCOMES.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex min-w-0 flex-col gap-2 text-sm font-medium">
                Contributing factor
                <select
                  value={contributingFactor}
                  onChange={(e) => setContributingFactor(e.target.value)}
                  className="field w-full"
                >
                  <option value="">Not specified</option>
                  {CONTRIBUTING_FACTORS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex min-w-0 flex-col gap-2 text-sm font-medium">
                When (optional)
                <input
                  type="date"
                  value={incidentDate}
                  onChange={(e) => setIncidentDate(e.target.value)}
                  className="field w-full"
                />
              </label>
              <label className="flex min-w-0 flex-col gap-2 text-sm font-medium">
                Time of day
                <select
                  value={timeOfDay}
                  onChange={(e) => setTimeOfDay(e.target.value)}
                  className="field w-full"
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
                className="field w-full file:mr-3 file:border-0 file:bg-foreground file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-background"
              />
              {files && files.length > 0 && (
                <span className="text-xs opacity-70">
                  {files.length} file{files.length === 1 ? "" : "s"} selected
                </span>
              )}
            </label>
          </div>
        </section>

        <section className="section">
          <h2 className="heading">About you</h2>
          <div className="flex min-w-0 flex-col gap-6">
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

            {error && (
              <div role="alert" className="text-sm font-medium text-accent">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || loadingLocked}
              className="btn mt-2 self-start"
            >
              {submitting ? "Submitting…" : "Submit report"}
            </button>
          </div>
        </section>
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
