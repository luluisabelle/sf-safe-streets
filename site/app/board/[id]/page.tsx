import { notFound } from "next/navigation";
import { LocationHover } from "@/components/LocationHover";
import { sql } from "@/lib/db";
import { ExperiencesSection, LetterDrafter } from "./ReportDetailClient";

// Always reflects live DB state -- must not be statically prerendered at
// build time under cacheComponents.
export const instant = false;

interface Report {
  id: number;
  title: string;
  location_text: string;
  neighborhood: string | null;
  lat: number | null;
  lon: number | null;
  story: string;
  author_name: string;
  created_at: string;
}
interface Media {
  id: number;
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

async function getReportDetail(id: string) {
  const db = sql();
  const [report] = (await db`SELECT * FROM reports WHERE id = ${id}`) as unknown as Report[];
  if (!report) return null;

  const media = (await db`
    SELECT id, url, media_type FROM report_media WHERE report_id = ${id} ORDER BY created_at ASC
  `) as unknown as Media[];
  const experiences = (await db`
    SELECT id, author_name, body, near_miss, created_at FROM experiences WHERE report_id = ${id} ORDER BY created_at ASC
  `) as unknown as Experience[];

  return { report, media, experiences };
}

export default async function ReportDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getReportDetail(id);
  if (!data) notFound();
  const { report, media, experiences } = data;

  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <h1 className="text-2xl font-semibold">{report.title}</h1>
      <div className="mt-1 text-sm opacity-60">
        {report.lat != null && report.lon != null ? (
          <LocationHover name={report.location_text} lat={report.lat} lon={report.lon}>
            {report.location_text}
          </LocationHover>
        ) : (
          report.location_text
        )}
        {report.neighborhood ? ` · ${report.neighborhood}` : ""} · reported by {report.author_name}
      </div>

      <p className="mt-4 whitespace-pre-wrap">{report.story}</p>

      {media.length > 0 && (
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {media.map((m) =>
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

      <ExperiencesSection reportId={report.id} initialExperiences={experiences} />
      <LetterDrafter reportId={report.id} />
    </div>
  );
}
