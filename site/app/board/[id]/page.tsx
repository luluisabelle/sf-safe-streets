import { notFound } from "next/navigation";
import Link from "next/link";
import { LocationHover } from "@/components/LocationHover";
import { sql } from "@/lib/db";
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
  incident_type: string | null;
  near_miss: boolean;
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
  near_miss: boolean;
  incident_type: string | null;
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
  const [intersection] = (await db`SELECT * FROM intersections WHERE id = ${id}`) as unknown as IntersectionRow[];
  if (!intersection) return null;

  const reports = (await db`
    SELECT id, title, story, author_name, incident_type, near_miss, incident_date, time_of_day, created_at
    FROM reports WHERE intersection_id = ${id} ORDER BY created_at DESC
  `) as unknown as ReportRow[];
  const reportIds = reports.map((r) => r.id);
  const media = reportIds.length
    ? ((await db`
        SELECT id, report_id, url, media_type FROM report_media WHERE report_id = ANY(${reportIds}) ORDER BY created_at ASC
      `) as unknown as Media[])
    : [];
  const experiences = (await db`
    SELECT id, author_name, body, near_miss, incident_type, incident_date, time_of_day, created_at
    FROM experiences WHERE intersection_id = ${id} ORDER BY created_at DESC
  `) as unknown as ExperienceRow[];

  return { intersection, reports, media, experiences };
}

export default async function IntersectionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getIntersectionDetail(id);
  if (!data) notFound();
  const { intersection, reports, media, experiences } = data;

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
      incident_type: r.incident_type,
      near_miss: r.near_miss,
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
      incident_type: e.incident_type,
      near_miss: e.near_miss,
      incident_date: iso(e.incident_date),
      time_of_day: e.time_of_day,
      created_at: iso(e.created_at)!,
      media: [],
    })),
  ].sort((a, b) => b.created_at.localeCompare(a.created_at));

  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <h1 className="text-2xl font-semibold">
        {intersection.lat != null && intersection.lon != null ? (
          <LocationHover name={intersection.location_text} lat={intersection.lat} lon={intersection.lon}>
            {intersection.location_text}
          </LocationHover>
        ) : (
          intersection.location_text
        )}
      </h1>
      {intersection.neighborhood && <div className="mt-1 text-sm opacity-60">{intersection.neighborhood}</div>}

      <div className="mt-6 flex items-center justify-between">
        <h2 className="text-lg font-semibold">
          {entries.length} report{entries.length === 1 ? "" : "s"} at this intersection
        </h2>
        <Link
          href={`/board/new?intersection=${intersection.id}`}
          className="rounded-md bg-foreground px-3 py-1.5 text-sm font-medium text-background"
        >
          Add a report here
        </Link>
      </div>

      <IntersectionFeed intersectionId={intersection.id} initialEntries={entries} />
      <LetterDrafter intersectionId={intersection.id} />
    </div>
  );
}
