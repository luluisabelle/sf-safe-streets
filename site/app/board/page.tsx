import Link from "next/link";
import { sql } from "@/lib/db";

export const metadata = { title: "Neighborhood bulletin board · SaFer Streets" };
// Always reflects live DB state (new reports, new experiences) -- must not
// be statically prerendered at build time under cacheComponents.
export const instant = false;

interface IntersectionRow {
  id: number;
  location_text: string;
  neighborhood: string | null;
  created_at: string;
  report_count: number;
  experience_count: number;
  near_miss_count: number;
  media_count: number;
}

async function getIntersections(query: string): Promise<IntersectionRow[]> {
  const db = sql();
  const pattern = `%${query.trim()}%`;
  return (await db`
    SELECT
      i.id, i.location_text, i.neighborhood, i.created_at,
      COUNT(DISTINCT r.id)::int AS report_count,
      COUNT(DISTINCT e.id)::int AS experience_count,
      COUNT(DISTINCT e.id) FILTER (WHERE e.near_miss)::int AS near_miss_count,
      COUNT(DISTINCT m.id)::int AS media_count
    FROM intersections i
    LEFT JOIN reports r ON r.intersection_id = i.id
    LEFT JOIN experiences e ON e.intersection_id = i.id
    LEFT JOIN report_media m ON m.report_id = r.id
    WHERE ${query.trim().length === 0} OR i.location_text ILIKE ${pattern} OR i.neighborhood ILIKE ${pattern}
    GROUP BY i.id
    ORDER BY GREATEST(i.created_at, MAX(r.created_at), MAX(e.created_at)) DESC NULLS LAST
  `) as unknown as IntersectionRow[];
}

export default async function BoardPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const query = q ?? "";
  const intersections = await getIntersections(query);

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
        thread. Each board below is scoped to one intersection, so everything reported about it
        stays together. Everything here is self-reported — clearly separate from the official
        DataSF crash data used elsewhere on this site, never conflated with it.
      </p>

      <form className="mt-6">
        <input
          type="search"
          name="q"
          defaultValue={query}
          placeholder="Search by intersection or neighborhood, e.g. Frederick & Stanyan"
          className="w-full rounded-md border border-black/10 bg-transparent px-3 py-2 text-sm dark:border-white/20"
        />
      </form>

      <div className="mt-6 space-y-4">
        {intersections.length === 0 && query && (
          <p className="opacity-60">
            No boards match &quot;{query}&quot;.{" "}
            <Link href="/board" className="underline">
              Clear search
            </Link>
          </p>
        )}
        {intersections.length === 0 && !query && (
          <p className="opacity-60">No reports yet. Be the first to flag an intersection.</p>
        )}
        {intersections.map((i) => (
          <Link
            key={i.id}
            href={`/board/${i.id}`}
            className="block rounded-md border border-black/10 p-4 hover:border-black/30 dark:border-white/20 dark:hover:border-white/40"
          >
            <div className="font-medium">
              {i.location_text}
              {i.neighborhood ? ` · ${i.neighborhood}` : ""}
            </div>
            <div className="mt-2 flex gap-4 text-xs opacity-60">
              <span>
                {i.report_count} report{i.report_count === 1 ? "" : "s"}
              </span>
              {i.experience_count > 0 && (
                <span>
                  {i.experience_count} neighbor experience{i.experience_count === 1 ? "" : "s"}
                </span>
              )}
              {i.near_miss_count > 0 && <span>{i.near_miss_count} near-miss reports</span>}
              {i.media_count > 0 && (
                <span>
                  {i.media_count} photo/video{i.media_count === 1 ? "" : "s"}
                </span>
              )}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
