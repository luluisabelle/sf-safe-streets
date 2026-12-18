"use client";

import { Fragment, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { INCIDENT_TYPES, TIME_OF_DAY, incidentTypeLabel, timeOfDayLabel } from "@/lib/incidentTypes";

interface Media {
  id: number;
  url: string;
  media_type: "photo" | "video";
}

export interface FeedEntry {
  id: string;
  kind: "report" | "experience";
  author_name: string;
  title: string | null;
  text: string;
  incident_type: string | null;
  near_miss: boolean;
  incident_date: string | null;
  time_of_day: string | null;
  created_at: string;
  media: Media[];
}

function entryDate(e: FeedEntry): string {
  return (e.incident_date ?? e.created_at).slice(0, 10);
}

function EntryBadges({ entry }: { entry: FeedEntry }) {
  return (
    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs opacity-60">
      <span>reported by {entry.author_name}</span>
      <span>·</span>
      <span>{entryDate(entry)}</span>
      {entry.time_of_day && (
        <>
          <span>·</span>
          <span>{timeOfDayLabel(entry.time_of_day)}</span>
        </>
      )}
      {entry.incident_type && (
        <span
          className={
            entry.near_miss
              ? "rounded-full bg-accent/10 px-2 py-0.5 text-accent"
              : "rounded-full bg-black/5 px-2 py-0.5 dark:bg-white/10"
          }
        >
          {incidentTypeLabel(entry.incident_type)}
        </span>
      )}
    </div>
  );
}

export function IntersectionFeed({
  intersectionId,
  initialEntries,
}: {
  intersectionId: number;
  initialEntries: FeedEntry[];
}) {
  const [entries, setEntries] = useState(initialEntries);
  const [view, setView] = useState<"bulletin" | "data">("bulletin");

  return (
    <div className="mt-4">
      <div className="flex gap-1 rounded-md border border-black/10 p-1 text-sm dark:border-white/20">
        {(["bulletin", "data"] as const).map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => setView(v)}
            className={`flex-1 rounded px-3 py-1.5 font-medium ${
              view === v ? "bg-foreground text-background" : "opacity-60 hover:opacity-100"
            }`}
          >
            {v === "bulletin" ? "Bulletin view" : "Data view"}
          </button>
        ))}
      </div>

      {view === "bulletin" ? (
        <BulletinView entries={entries} />
      ) : (
        <DataView entries={entries} />
      )}

      <ExperienceForm intersectionId={intersectionId} onAdded={(e) => setEntries((prev) => [e, ...prev])} />
    </div>
  );
}

function BulletinView({ entries }: { entries: FeedEntry[] }) {
  if (entries.length === 0) {
    return <p className="mt-4 opacity-60">No reports yet. Be the first to flag this intersection.</p>;
  }
  return (
    <div className="mt-4 space-y-4">
      {entries.map((entry) => (
        <div key={entry.id} className="rounded-md border border-black/10 p-4 text-sm dark:border-white/20">
          {entry.title && <div className="font-medium">{entry.title}</div>}
          <EntryBadges entry={entry} />
          <p className="mt-2 whitespace-pre-wrap opacity-90">{entry.text}</p>
          {entry.media.length > 0 && (
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {entry.media.map((m) =>
                m.media_type === "video" ? (
                  // eslint-disable-next-line jsx-a11y/media-has-caption
                  <video key={m.id} src={m.url} controls className="aspect-square w-full rounded-md object-cover" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={m.id} src={m.url} alt="" className="aspect-square w-full rounded-md object-cover" />
                )
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

type SortKey = "date" | "type" | "time_of_day" | "near_miss" | "author";

function DataView({ entries }: { entries: FeedEntry[] }) {
  const [typeFilter, setTypeFilter] = useState("all");
  const [timeFilter, setTimeFilter] = useState("all");
  const [nearMissOnly, setNearMissOnly] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>("date");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [expanded, setExpanded] = useState<string | null>(null);

  const rows = useMemo(() => {
    let filtered = entries;
    if (typeFilter !== "all") filtered = filtered.filter((e) => e.incident_type === typeFilter);
    if (timeFilter !== "all") filtered = filtered.filter((e) => e.time_of_day === timeFilter);
    if (nearMissOnly) filtered = filtered.filter((e) => e.near_miss);

    const sorted = [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortKey === "date") cmp = entryDate(a).localeCompare(entryDate(b));
      else if (sortKey === "type") cmp = incidentTypeLabel(a.incident_type).localeCompare(incidentTypeLabel(b.incident_type));
      else if (sortKey === "time_of_day") cmp = timeOfDayLabel(a.time_of_day).localeCompare(timeOfDayLabel(b.time_of_day));
      else if (sortKey === "near_miss") cmp = Number(a.near_miss) - Number(b.near_miss);
      else if (sortKey === "author") cmp = a.author_name.localeCompare(b.author_name);
      return sortDir === "asc" ? cmp : -cmp;
    });
    return sorted;
  }, [entries, typeFilter, timeFilter, nearMissOnly, sortKey, sortDir]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  }

  const headers: { key: SortKey; label: string }[] = [
    { key: "date", label: "Date" },
    { key: "type", label: "Type" },
    { key: "time_of_day", label: "Time of day" },
    { key: "near_miss", label: "Near-miss" },
    { key: "author", label: "Reported by" },
  ];

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-md border border-black/10 bg-transparent px-2 py-1 dark:border-white/20"
        >
          <option value="all">All types</option>
          {INCIDENT_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
        <select
          value={timeFilter}
          onChange={(e) => setTimeFilter(e.target.value)}
          className="rounded-md border border-black/10 bg-transparent px-2 py-1 dark:border-white/20"
        >
          <option value="all">Any time of day</option>
          {TIME_OF_DAY.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-1.5 opacity-80">
          <input type="checkbox" checked={nearMissOnly} onChange={(e) => setNearMissOnly(e.target.checked)} />
          Near-miss only
        </label>
      </div>

      <div className="mt-3 overflow-x-auto rounded-md border border-black/10 dark:border-white/20">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-black/10 dark:border-white/20">
              {headers.map((h) => (
                <th key={h.key} className="whitespace-nowrap px-3 py-2 font-medium">
                  <button type="button" onClick={() => toggleSort(h.key)} className="hover:underline">
                    {h.label}
                    {sortKey === h.key ? (sortDir === "asc" ? " ↑" : " ↓") : ""}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={headers.length} className="px-3 py-4 text-center opacity-60">
                  No reports match these filters.
                </td>
              </tr>
            )}
            {rows.map((entry) => (
              <Fragment key={entry.id}>
                <tr
                  onClick={() => setExpanded((cur) => (cur === entry.id ? null : entry.id))}
                  className="cursor-pointer border-b border-black/5 hover:bg-black/5 dark:border-white/10 dark:hover:bg-white/5"
                >
                  <td className="whitespace-nowrap px-3 py-2">{entryDate(entry)}</td>
                  <td className="whitespace-nowrap px-3 py-2">{incidentTypeLabel(entry.incident_type)}</td>
                  <td className="whitespace-nowrap px-3 py-2">{timeOfDayLabel(entry.time_of_day)}</td>
                  <td className="whitespace-nowrap px-3 py-2">{entry.near_miss ? "Yes" : "No"}</td>
                  <td className="whitespace-nowrap px-3 py-2">{entry.author_name}</td>
                </tr>
                {expanded === entry.id && (
                  <tr className="border-b border-black/5 bg-black/5 dark:border-white/10 dark:bg-white/5">
                    <td colSpan={headers.length} className="px-3 py-3">
                      {entry.title && <div className="font-medium">{entry.title}</div>}
                      <p className="mt-1 whitespace-pre-wrap">{entry.text}</p>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ExperienceForm({
  intersectionId,
  onAdded,
}: {
  intersectionId: number;
  onAdded: (e: FeedEntry) => void;
}) {
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [authorName, setAuthorName] = useState("");
  const [body, setBody] = useState("");
  const [incidentType, setIncidentType] = useState("");
  const [incidentDate, setIncidentDate] = useState("");
  const [timeOfDay, setTimeOfDay] = useState("");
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
        body: JSON.stringify({
          author_name: isAnonymous ? "Anonymous" : authorName,
          body,
          incident_type: incidentType || null,
          incident_date: incidentDate || null,
          time_of_day: timeOfDay || null,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error ?? "Failed to add experience");
      onAdded({
        id: `experience-${data.experience.id}`,
        kind: "experience",
        author_name: data.experience.author_name,
        title: null,
        text: data.experience.body,
        incident_type: data.experience.incident_type,
        near_miss: data.experience.near_miss,
        incident_date: data.experience.incident_date,
        time_of_day: data.experience.time_of_day,
        created_at: data.experience.created_at,
        media: [],
      });
      setAuthorName("");
      setIsAnonymous(false);
      setBody("");
      setIncidentType("");
      setIncidentDate("");
      setTimeOfDay("");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3 rounded-md border border-black/10 p-4 dark:border-white/20">
      <div className="text-sm font-medium">Add your own experience with this intersection</div>
      <textarea
        required
        rows={3}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="What did you see or experience here?"
        className="rounded-md border border-black/10 bg-transparent px-3 py-2 text-sm dark:border-white/20"
      />
      <div className="flex flex-wrap gap-3">
        <label className="flex flex-col gap-1 text-sm">
          Type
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
      <label className="flex items-center gap-2 text-sm opacity-80">
        <input type="checkbox" checked={isAnonymous} onChange={(e) => setIsAnonymous(e.target.checked)} />
        Post anonymously (don&apos;t share my name)
      </label>
      {!isAnonymous && (
        <input
          required={!isAnonymous}
          value={authorName}
          onChange={(e) => setAuthorName(e.target.value)}
          placeholder="Your name (shown publicly)"
          className="rounded-md border border-black/10 bg-transparent px-3 py-2 text-sm dark:border-white/20"
        />
      )}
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
