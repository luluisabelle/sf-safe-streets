"use client";

import { Fragment, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  INCIDENT_TYPES,
  TIME_OF_DAY,
  incidentTypeLabel,
  timeOfDayLabel,
} from "@/lib/incidentTypes";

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

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2026-12-10" -> "10 Dec 2026". Plain string work rather than Intl, so the
// server and browser can't disagree on locale or time zone.
function displayDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

function EntryMeta({ entry }: { entry: FeedEntry }) {
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-sm md:flex-col">
      {entry.incident_type && (
        <span className={`font-semibold ${entry.near_miss ? "text-accent" : ""}`}>
          {incidentTypeLabel(entry.incident_type)}
        </span>
      )}
      <span>
        {displayDate(entryDate(entry))}
        {entry.time_of_day && `, ${timeOfDayLabel(entry.time_of_day).toLowerCase()}`}
      </span>
      <span className="opacity-70">Reported by {entry.author_name}</span>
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
      <div className="flex gap-6">
        {(["bulletin", "data"] as const).map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={view === v}
            onClick={() => setView(v)}
            className={`cursor-pointer border-b-2 pb-1 ${
              view === v ? "border-accent" : "border-transparent opacity-70 hover:opacity-100"
            }`}
          >
            {v === "bulletin" ? "Bulletin view" : "Data view"}
          </button>
        ))}
      </div>

      {view === "bulletin" ? <BulletinView entries={entries} /> : <DataView entries={entries} />}

      <ExperienceForm
        intersectionId={intersectionId}
        onAdded={(e) => setEntries((prev) => [e, ...prev])}
      />
    </div>
  );
}

function BulletinView({ entries }: { entries: FeedEntry[] }) {
  if (entries.length === 0) {
    return (
      <p className="mt-4 opacity-60">No reports yet. Be the first to flag this intersection.</p>
    );
  }
  return (
    <div className="rows mt-10">
      {entries.map((entry) => (
        <article
          key={entry.id}
          className="grid gap-x-12 gap-y-3 md:grid-cols-[14rem_minmax(0,1fr)]"
        >
          <EntryMeta entry={entry} />
          <div className="max-w-2xl">
            {entry.title && <h3 className="heading mb-2">{entry.title}</h3>}
            <p className="text-lg leading-relaxed whitespace-pre-wrap">{entry.text}</p>
            {entry.media.length > 0 && (
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {entry.media.map((m) =>
                  m.media_type === "video" ? (
                    // eslint-disable-next-line jsx-a11y/media-has-caption
                    <video
                      key={m.id}
                      src={m.url}
                      controls
                      className="aspect-square w-full object-cover"
                    />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={m.id}
                      src={m.url}
                      alt=""
                      className="aspect-square w-full object-cover"
                    />
                  )
                )}
              </div>
            )}
          </div>
        </article>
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
      else if (sortKey === "type")
        cmp = incidentTypeLabel(a.incident_type).localeCompare(incidentTypeLabel(b.incident_type));
      else if (sortKey === "time_of_day")
        cmp = timeOfDayLabel(a.time_of_day).localeCompare(timeOfDayLabel(b.time_of_day));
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
          className="field"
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
          className="field"
        >
          <option value="all">Any time of day</option>
          {TIME_OF_DAY.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-1.5 opacity-80">
          <input
            type="checkbox"
            checked={nearMissOnly}
            onChange={(e) => setNearMissOnly(e.target.checked)}
          />
          Near-miss only
        </label>
      </div>

      <div className="mt-6 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-foreground">
              {headers.map((h) => (
                <th key={h.key} className="whitespace-nowrap py-3 pr-6 font-medium">
                  <button
                    type="button"
                    onClick={() => toggleSort(h.key)}
                    className="hover:underline"
                  >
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
                  className="cursor-pointer border-b border-line hover:bg-wash"
                >
                  <td className="whitespace-nowrap py-3 pr-6 tabular-nums">{entryDate(entry)}</td>
                  <td className="whitespace-nowrap py-3 pr-6">
                    {incidentTypeLabel(entry.incident_type)}
                  </td>
                  <td className="whitespace-nowrap py-3 pr-6">
                    {timeOfDayLabel(entry.time_of_day)}
                  </td>
                  <td className="whitespace-nowrap py-3 pr-6">
                    {entry.near_miss ? "Yes" : "No"}
                  </td>
                  <td className="whitespace-nowrap py-3 pr-6">{entry.author_name}</td>
                </tr>
                {expanded === entry.id && (
                  <tr className="border-b border-line bg-wash">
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
    <form onSubmit={handleSubmit} className="section">
      <h2 className="heading">Add your own experience with this intersection</h2>
      <div className="flex max-w-2xl flex-col gap-5">
        <textarea
          required
          rows={3}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          aria-label="Your experience"
          placeholder="What did you see or experience here?"
          className="field"
        />
        <div className="flex flex-wrap gap-3">
          <label className="flex flex-col gap-2 text-sm font-medium">
            Type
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
        <label className="flex items-center gap-2 text-sm opacity-80">
          <input
            type="checkbox"
            checked={isAnonymous}
            onChange={(e) => setIsAnonymous(e.target.checked)}
          />
          Post anonymously (don&apos;t share my name)
        </label>
        {!isAnonymous && (
          <input
            required={!isAnonymous}
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
            placeholder="Your name (shown publicly)"
            className="field"
          />
        )}
        {error && <div className="text-sm text-red-600 dark:text-red-400">{error}</div>}
        <button type="submit" disabled={submitting} className="self-start btn">
          {submitting ? "Adding…" : "Add my experience"}
        </button>
      </div>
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
    <div className="mt-20 grid gap-x-12 gap-y-6 bg-bridge p-6 text-white md:grid-cols-2 md:p-10">
      <h2 className="text-3xl leading-[1.05] font-semibold tracking-tight text-balance md:text-4xl">
        Draft a letter to a city official about this intersection
      </h2>
      <div>
        <p className="leading-relaxed">
          Combines the official DataSF crash record for this location with the neighbor experiences
          reported here, clearly labeled as two separate kinds of evidence. Nothing is sent
          automatically — you review, edit, and send it yourself.
        </p>

        {!draft && (
          <>
            <label className="mt-5 flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 accent-black"
              />
              I understand this draft will reference all reports and experiences above, and that
              I&apos;m responsible for reviewing, personalizing, and sending it myself if I choose
              to.
            </label>
            <button
              onClick={handleDraft}
              disabled={!consent || loading}
              className="mt-6 cursor-pointer bg-white px-5 py-2.5 text-sm font-medium text-black transition-colors hover:bg-black hover:text-white focus-visible:outline-white disabled:pointer-events-none disabled:bg-white/25 disabled:text-white"
            >
              {loading ? "Drafting…" : "Draft the letter"}
            </button>
          </>
        )}

        {error && (
          <div role="alert" className="mt-4 text-sm font-medium">
            {error}
          </div>
        )}
      </div>

      {draft && (
        <div className="bg-background p-6 text-foreground md:col-span-2 md:p-10">
          <div className="prose prose-neutral dark:prose-invert max-w-2xl">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{draft}</ReactMarkdown>
          </div>
          <button
            onClick={() => navigator.clipboard.writeText(draft)}
            className="btn btn-quiet mt-6"
          >
            Copy to clipboard
          </button>
        </div>
      )}
    </div>
  );
}
