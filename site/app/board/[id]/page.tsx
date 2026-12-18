import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { findCorner } from "@/lib/crashTools";
import { sql } from "@/lib/db";
import { satelliteUrl } from "@/lib/satellite";
import { displayStreetName } from "@/lib/streetName";
import { IntersectionFeed, LetterDrafter, type FeedEntry } from "./ReportDetailClient";

// Always reflects live DB state -- must not be statically prerendered at
// build time under cacheComponents.
export const instant = false;

interface IntersectionRow {
  id: number;
  location_text: string;
  neighborhood: string | null;
  lat: number | null;
  lon: number | null;
}
interface ReportRow {
  id: number;
  title: string;
  story: string;
  author_name: string;
  outcome: string;
  contributing_factor: string | null;
  incident_date: string | null;
  time_of_day: string | null;
  created_at: string;
}
interface Media {
  id: number;
  report_id: number;
  url: string;
  media_type: "photo" | "video";
}
interface ExperienceRow {
  id: number;
  author_name: string;
  body: string;
  outcome: string;
  contributing_factor: string | null;
  incident_date: string | null;
  time_of_day: string | null;
  created_at: string;
}

// The Neon driver returns TIMESTAMPTZ/DATE columns as native Date objects,
// not strings, even though the raw SQL result is spread into plain
// interfaces above. Normalize to ISO strings here so string methods
// (.localeCompare, .slice) used for sorting/display downstream don't
// crash on a Date instance.
function iso(value: string | Date | null): string | null {
  if (value == null) return null;
  return value instanceof Date ? value.toISOString() : value;
}

async function getIntersectionDetail(id: string) {
  const db = sql();
  const [intersection] =
    (await db`SELECT * FROM intersections WHERE id = ${id}`) as unknown as IntersectionRow[];
  if (!intersection) return null;

  const reports = (await db`
    SELECT id, title, story, author_name, outcome, contributing_factor, incident_date, time_of_day, created_at
    FROM reports WHERE intersection_id = ${id} ORDER BY created_at DESC
  `) as unknown as ReportRow[];
  const reportIds = reports.map((r) => r.id);
  const media = reportIds.length
    ? ((await db`
        SELECT id, report_id, url, media_type FROM report_media WHERE report_id = ANY(${reportIds}) ORDER BY created_at ASC
      `) as unknown as Media[])
    : [];
  const experiences = (await db`
    SELECT id, author_name, body, outcome, contributing_factor, incident_date, time_of_day, created_at
    FROM experiences WHERE intersection_id = ${id} ORDER BY created_at DESC
  `) as unknown as ExperienceRow[];

  return { intersection, reports, media, experiences };
}

async function SatelliteView({ intersection, label }: { intersection: IntersectionRow; label: string }) {
  const corner = await findCorner(intersection.location_text).catch(() => null);
  const lat = corner?.lat ?? intersection.lat;
  const lon = corner?.lon ?? intersection.lon;
  if (lat == null || lon == null) return null;

  return (
    <figure>
      <div className="relative bg-wash">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={satelliteUrl(lat, lon, 640)}
          alt={`Satellite view of ${label}`}
          width={640}
          height={640}
          className="aspect-3/2 w-full object-cover contrast-125 grayscale md:aspect-square"
        />
        {/* The crop is centered on the corner; only mark it when we know exactly where that is */}
        {corner?.exact && (
          <span
            aria-hidden
            className="absolute top-1/2 left-1/2 size-14 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-bridge"
          />
        )}
      </div>
      <figcaption className="mt-1.5 text-xs opacity-70">Imagery: Esri World Imagery</figcaption>
    </figure>
  );
}

export default async function IntersectionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getIntersectionDetail(id);
  if (!data) notFound();
  const { intersection, reports, media, experiences } = data;

  const streets = displayStreetName(intersection.location_text).split(/\s+&\s+/);

  // Reports and experiences are merged into one feed here -- a dedicated
  // "report" vs "experience" split on the page was confusing when the
  // whole point is that everything about one intersection belongs together.
  const entries: FeedEntry[] = [
    ...reports.map((r) => ({
      id: `report-${r.id}`,
      kind: "report" as const,
      author_name: r.author_name,
      title: r.title,
      text: r.story,
      outcome: r.outcome,
      contributing_factor: r.contributing_factor,
      incident_date: iso(r.incident_date),
      time_of_day: r.time_of_day,
      created_at: iso(r.created_at)!,
      media: media.filter((m) => m.report_id === r.id),
    })),
    ...experiences.map((e) => ({
      id: `experience-${e.id}`,
      kind: "experience" as const,
      author_name: e.author_name,
      title: null,
      text: e.body,
      outcome: e.outcome,
      contributing_factor: e.contributing_factor,
      incident_date: iso(e.incident_date),
      time_of_day: e.time_of_day,
      created_at: iso(e.created_at)!,
      media: [],
    })),
  ].sort((a, b) => b.created_at.localeCompare(a.created_at));

  return (
    <div className="page">
      <header className="grid items-end gap-x-12 gap-y-8 md:grid-cols-[minmax(0,1fr)_17rem]">
        <div>
          {intersection.neighborhood && <p className="mb-5 text-lg">{intersection.neighborhood}</p>}
          <h1 className="display">
            {streets.map((street, i) => (
              <span key={i} className="block">
                {i > 0 && <span className="text-accent">&amp; </span>}
                {street}
              </span>
            ))}
          </h1>
        </div>
        <Suspense fallback={<div className="aspect-3/2 w-full bg-wash md:aspect-square" />}>
          <SatelliteView intersection={intersection} label={streets.join(" and ")} />
        </Suspense>
      </header>

      <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t-2 border-foreground pt-5">
        <h2 className="heading">
          {entries.length} report{entries.length === 1 ? "" : "s"} at this intersection
        </h2>
        <Link href={`/board/new?intersection=${intersection.id}`} className="btn">
          Add a report here
        </Link>
      </div>

      <IntersectionFeed intersectionId={intersection.id} initialEntries={entries} />
      <LetterDrafter intersectionId={intersection.id} />
    </div>
  );
}
