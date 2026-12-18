import Link from "next/link";
import { sql } from "@/lib/db";

export const metadata = { title: "Neighborhood bulletin board · SaFer Streets" };
// Always reflects live DB state (new reports, new experiences) -- must not
// be statically prerendered at build time under cacheComponents.
export const instant = false;

interface ReportRow {
  id: number;
  title: string;
  location_text: string;
  neighborhood: string | null;
  created_at: string;
  experience_count: number;
  near_miss_count: number;
  media_count: number;
}

async function getReports(): Promise<ReportRow[]> {
  const db = sql();
  return (await db`
    SELECT
      r.id, r.title, r.location_text, r.neighborhood, r.created_at,
      COUNT(DISTINCT e.id)::int AS experience_count,
      COUNT(DISTINCT e.id) FILTER (WHERE e.near_miss)::int AS near_miss_count,
      COUNT(DISTINCT m.id)::int AS media_count
    FROM reports r
    LEFT JOIN experiences e ON e.report_id = r.id
    LEFT JOIN report_media m ON m.report_id = r.id
    GROUP BY r.id
    ORDER BY r.created_at DESC
  `) as unknown as ReportRow[];
}

export default async function BoardPage() {
  const reports = await getReports();

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Neighborhood bulletin board</h1>
        <Link href="/board/new" className="rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background">
          Report a dangerous intersection
        </Link>
      </div>
      <p className="mt-2 opacity-70">
        This is where neighbors&apos; experiences live instead of getting lost in a long Facebook
        thread. Everything here is self-reported — clearly separate from the official DataSF crash
        data used elsewhere on this site, never conflated with it.
      </p>

      <div className="mt-8 space-y-4">
        {reports.length === 0 && (
          <p className="opacity-60">No reports yet. Be the first to flag an intersection.</p>
        )}
        {reports.map((r) => (
          <Link
            key={r.id}
            href={`/board/${r.id}`}
            className="block rounded-md border border-black/10 p-4 hover:border-black/30 dark:border-white/20 dark:hover:border-white/40"
          >
            <div className="font-medium">{r.title}</div>
            <div className="text-sm opacity-60">
              {r.location_text}
              {r.neighborhood ? ` · ${r.neighborhood}` : ""}
            </div>
            <div className="mt-2 flex gap-4 text-xs opacity-60">
              <span>
                {r.experience_count} neighbor{r.experience_count === 1 ? "" : "s"} reported
              </span>
              {r.near_miss_count > 0 && <span>{r.near_miss_count} near-miss reports</span>}
              {r.media_count > 0 && (
                <span>
                  {r.media_count} photo/video{r.media_count === 1 ? "" : "s"}
                </span>
              )}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
