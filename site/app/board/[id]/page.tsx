import Link from "next/link";
import { notFound } from "next/navigation";
import { LocationHover } from "@/components/LocationHover";
import { sql } from "@/lib/db";
import { ExperiencesSection, LetterDrafter } from "./ReportDetailClient";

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
  created_at: string;
}
interface Media {
  id: number;
  report_id: number;
  url: string;
  media_type: "photo" | "video";
}
interface Experience {
  id: number;
  author_name: string;
  body: string;
  near_miss: boolean;
  created_at: string;
}

async function getIntersectionDetail(id: string) {
  const db = sql();
  const [intersection] = (await db`SELECT * FROM intersections WHERE id = ${id}`) as unknown as IntersectionRow[];
  if (!intersection) return null;

  const reports = (await db`
    SELECT id, title, story, author_name, created_at FROM reports WHERE intersection_id = ${id} ORDER BY created_at ASC
  `) as unknown as ReportRow[];
  const reportIds = reports.map((r) => r.id);
  const media = reportIds.length
    ? ((await db`
        SELECT id, report_id, url, media_type FROM report_media WHERE report_id = ANY(${reportIds}) ORDER BY created_at ASC
      `) as unknown as Media[])
    : [];
  const experiences = (await db`
    SELECT id, author_name, body, near_miss, created_at FROM experiences WHERE intersection_id = ${id} ORDER BY created_at ASC
  `) as unknown as Experience[];

  return { intersection, reports, media, experiences };
}

export default async function IntersectionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getIntersectionDetail(id);
  if (!data) notFound();
  const { intersection, reports, media, experiences } = data;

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
          {reports.length} report{reports.length === 1 ? "" : "s"} at this intersection
        </h2>
        <Link
          href={`/board/new?intersection=${intersection.id}`}
          className="rounded-md bg-foreground px-3 py-1.5 text-sm font-medium text-background"
        >
          Add a report here
        </Link>
      </div>

      <div className="mt-4 space-y-6">
        {reports.map((r) => {
          const reportMedia = media.filter((m) => m.report_id === r.id);
          return (
            <div key={r.id} className="rounded-md border border-black/10 p-4 dark:border-white/20">
              <div className="font-medium">{r.title}</div>
              <div className="text-xs opacity-60">reported by {r.author_name}</div>
              <p className="mt-2 whitespace-pre-wrap text-sm">{r.story}</p>
              {reportMedia.length > 0 && (
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {reportMedia.map((m) =>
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
          );
        })}
      </div>

      <ExperiencesSection intersectionId={intersection.id} initialExperiences={experiences} />
      <LetterDrafter intersectionId={intersection.id} />
    </div>
  );
}
