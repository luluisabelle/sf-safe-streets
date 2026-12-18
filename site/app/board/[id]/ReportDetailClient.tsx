"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  CONTRIBUTING_FACTORS,
  OUTCOMES,
  TIME_OF_DAY,
  contributingFactorLabel,
  outcomeLabel,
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
  outcome: string;
  contributing_factor: string | null;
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
  const isNearMiss = entry.outcome === "near_miss";
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-sm md:flex-col">
      <span className={`font-semibold ${isNearMiss ? "text-accent" : ""}`}>
        {outcomeLabel(entry.outcome)}
        {entry.contributing_factor && ` · ${contributingFactorLabel(entry.contributing_factor)}`}
      </span>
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
      <p className="heading mt-8">No reports yet. Be the first to flag this intersection.</p>
    );
  }
  return (
    <div className="rows mt-8">
      {entries.map((entry) => (
        <article
          key={entry.id}
          className="grid items-baseline gap-x-12 gap-y-3 md:grid-cols-[14rem_minmax(0,1fr)]"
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

type SortKey = "date" | "outcome" | "factor" | "time_of_day" | "author";

function DataView({ entries }: { entries: FeedEntry[] }) {
  const [outcomeFilter, setOutcomeFilter] = useState("all");
  const [factorFilter, setFactorFilter] = useState("all");
  const [timeFilter, setTimeFilter] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("date");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [expanded, setExpanded] = useState<string | null>(null);

  const rows = useMemo(() => {
    let filtered = entries;
    if (outcomeFilter !== "all") filtered = filtered.filter((e) => e.outcome === outcomeFilter);
    if (factorFilter !== "all") filtered = filtered.filter((e) => e.contributing_factor === factorFilter);
    if (timeFilter !== "all") filtered = filtered.filter((e) => e.time_of_day === timeFilter);

    const sorted = [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortKey === "date") cmp = entryDate(a).localeCompare(entryDate(b));
      else if (sortKey === "outcome") cmp = outcomeLabel(a.outcome).localeCompare(outcomeLabel(b.outcome));
      else if (sortKey === "factor")
        cmp = contributingFactorLabel(a.contributing_factor).localeCompare(contributingFactorLabel(b.contributing_factor));
      else if (sortKey === "time_of_day")
        cmp = timeOfDayLabel(a.time_of_day).localeCompare(timeOfDayLabel(b.time_of_day));
      else if (sortKey === "author") cmp = a.author_name.localeCompare(b.author_name);
      return sortDir === "asc" ? cmp : -cmp;
    });
    return sorted;
  }, [entries, outcomeFilter, factorFilter, timeFilter, sortKey, sortDir]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  }

  // Phones show the first three columns; the rest moves into the expanded row
  const headers: { key: SortKey; label: string; wide?: boolean }[] = [
    { key: "date", label: "Date" },
    { key: "outcome", label: "Type" },
    { key: "factor", label: "Factor", wide: true },
    { key: "time_of_day", label: "Time of day" },
    { key: "author", label: "Reported by", wide: true },
  ];

  return (
    <div className="mt-8">
      <div className="grid grid-cols-2 items-center gap-3 text-sm sm:flex">
        <select
          aria-label="Filter by type of report"
          value={outcomeFilter}
          onChange={(e) => setOutcomeFilter(e.target.value)}
          className="field"
        >
          <option value="all">All types</option>
          {OUTCOMES.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by contributing factor"
          value={factorFilter}
          onChange={(e) => setFactorFilter(e.target.value)}
          className="field"
        >
          <option value="all">Any contributing factor</option>
          {CONTRIBUTING_FACTORS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by time of day"
          value={timeFilter}
          onChange={(e) => setTimeFilter(e.target.value)}
          className="field col-span-2 sm:col-span-1"
        >
          <option value="all">Any time of day</option>
          {TIME_OF_DAY.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-6 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-foreground">
              {headers.map((h) => (
                <th
                  key={h.key}
                  aria-sort={
                    sortKey !== h.key ? undefined : sortDir === "asc" ? "ascending" : "descending"
                  }
                  className={`py-3 pr-4 font-semibold whitespace-nowrap sm:pr-6 ${
                    h.wide ? "max-sm:hidden" : ""
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleSort(h.key)}
                    className="cursor-pointer hover:text-accent"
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
                <td colSpan={headers.length} className="heading py-6">
                  No reports match these filters.
                </td>
              </tr>
            )}
            {rows.map((entry) => (
              <Fragment key={entry.id}>
                <tr
                  onClick={() => setExpanded((cur) => (cur === entry.id ? null : entry.id))}
                  className={`group cursor-pointer align-baseline ${
                    expanded === entry.id ? "" : "border-b border-line"
                  }`}
                >
                  <td className="py-3 pr-4 whitespace-nowrap sm:pr-6">
                    {/* The click bubbles to the row; the button makes it keyboard-reachable */}
                    <button
                      type="button"
                      aria-expanded={expanded === entry.id}
                      className="cursor-pointer group-hover:text-accent"
                    >
                      <span
                        aria-hidden
                        className="inline-block w-5 text-left font-semibold text-accent"
                      >
                        {expanded === entry.id ? "−" : "+"}
                      </span>
                      {displayDate(entryDate(entry))}
                    </button>
                  </td>
                  <td
                    className={`py-3 pr-4 max-sm:w-full sm:pr-6 ${
                      entry.outcome === "near_miss" ? "font-semibold text-accent" : ""
                    }`}
                  >
                    {outcomeLabel(entry.outcome)}
                  </td>
                  <td className="py-3 pr-6 max-sm:hidden">{contributingFactorLabel(entry.contributing_factor)}</td>
                  <td className="py-3 pr-4 whitespace-nowrap sm:pr-6">
                    {timeOfDayLabel(entry.time_of_day)}
                  </td>
                  <td className="py-3 pr-6 max-sm:hidden">{entry.author_name}</td>
                </tr>
                {expanded === entry.id && (
                  <tr className="border-b border-line">
                    <td colSpan={headers.length} className="pt-1 pb-6 pl-5">
                      <div className="max-w-2xl text-base leading-relaxed">
                        {entry.title && <div className="font-semibold">{entry.title}</div>}
                        <p className="whitespace-pre-wrap">{entry.text}</p>
                        <p className="mt-2 text-sm opacity-70 sm:hidden">
                          Reported by {entry.author_name} · {contributingFactorLabel(entry.contributing_factor)}
                        </p>
                      </div>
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
  const [outcome, setOutcome] = useState("");
  const [contributingFactor, setContributingFactor] = useState("");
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
          outcome,
          contributing_factor: contributingFactor || null,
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
        outcome: data.experience.outcome,
        contributing_factor: data.experience.contributing_factor,
        incident_date: data.experience.incident_date,
        time_of_day: data.experience.time_of_day,
        created_at: data.experience.created_at,
        media: [],
      });
      setAuthorName("");
      setIsAnonymous(false);
      setBody("");
      setOutcome("");
      setContributingFactor("");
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
      <div className="flex flex-col gap-5">
        <textarea
          required
          rows={3}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          aria-label="Your experience"
          placeholder="What did you see or experience here?"
          className="field"
        />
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
        <label className="flex items-center gap-2 text-sm opacity-80">
          <input
            type="checkbox"
            checked={isAnonymous}
            onChange={(e) => setIsAnonymous(e.target.checked)}
          />
          Post anonymously (don&apos;t share my name)
        </label>
        {!isAnonymous && (
          <label className="flex flex-col gap-2 text-sm font-medium">
            Your name (shown publicly)
            <input
              required={!isAnonymous}
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              className="field"
            />
          </label>
        )}
        {error && (
          <div role="alert" className="text-sm font-medium text-accent">
            {error}
          </div>
        )}
        <button type="submit" disabled={submitting} className="self-start btn">
          {submitting ? "Adding…" : "Add my experience"}
        </button>
      </div>
    </form>
  );
}

function CopyButton({ text }: { text: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (status !== "copied") return;
    const timer = setTimeout(() => setStatus("idle"), 2500);
    return () => clearTimeout(timer);
  }, [status]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
      <button type="button" onClick={handleCopy} className="btn btn-quiet">
        Copy to clipboard
      </button>
      <span role="status" className="text-sm font-medium">
        {status === "copied" && "Copied"}
        {status === "failed" && "Couldn’t copy. Select the letter text and copy it instead."}
      </span>
    </div>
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
          reported here, clearly labeled as two separate kinds of evidence. A short note at the end credits the sources and links back to this page. Nothing is sent
          automatically — you review, edit, and send it yourself.
        </p>

        {!draft && (
          <>
            <label className="mt-6 flex cursor-pointer items-start gap-3 text-sm">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="size-5 shrink-0 accent-black focus-visible:outline-white"
              />
              I understand this draft will reference all reports and experiences above, and that
              I&apos;m responsible for reviewing, personalizing, and sending it myself if I choose
              to.
            </label>
            <button
              onClick={handleDraft}
              disabled={!consent || loading}
              className="mt-6 cursor-pointer border border-white bg-white px-5 py-2.5 text-sm font-medium text-black transition-colors hover:bg-black hover:text-white focus-visible:outline-white disabled:pointer-events-none disabled:border-white/60 disabled:bg-transparent disabled:text-white"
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
          <div className="prose prose-neutral dark:prose-invert prose-headings:font-semibold prose-headings:tracking-tight prose-h1:text-3xl prose-h2:text-xl max-w-2xl">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{draft}</ReactMarkdown>
          </div>
          <CopyButton text={draft} />
        </div>
      )}
    </div>
  );
}
