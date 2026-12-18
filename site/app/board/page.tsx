import Link from "next/link";
import { sql } from "@/lib/db";
import { displayStreetName } from "@/lib/streetName";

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

export default async function BoardPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = q ?? "";
  const intersections = await getIntersections(query);

  return (
    <div className="page">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <h1 className="title max-w-xl">Neighborhood bulletin board</h1>
        <Link href="/board/new" className="btn">
          Report a dangerous intersection
        </Link>
      </div>
      <p className="mt-6 max-w-2xl text-lg leading-relaxed opacity-80">
        This is where neighbors&apos; experiences live instead of getting lost in a long Facebook
        thread. Each board below is scoped to one intersection, so everything reported about it
        stays together. Everything here is self-reported — clearly separate from the official DataSF
        crash data used elsewhere on this site, never conflated with it.
      </p>

      <form className="mt-10">
        <input
          type="search"
          name="q"
          defaultValue={query}
          placeholder="Search by intersection or neighborhood, e.g. Frederick & Stanyan"
          className="field w-full"
        />
      </form>

      <div className="rows mt-12 border-t-2 border-foreground pt-5">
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
            className="group grid items-baseline gap-x-10 gap-y-2 md:grid-cols-[minmax(0,1fr)_11rem_11rem]"
          >
            <div className="text-2xl leading-tight font-semibold tracking-tight group-hover:text-accent md:text-3xl">
              {displayStreetName(i.location_text)}
            </div>
            <div className="text-sm">{i.neighborhood}</div>
            <div className="flex flex-wrap gap-x-4 text-sm opacity-70 md:flex-col">
              <span>
                {i.report_count} report{i.report_count === 1 ? "" : "s"}
              </span>
              {i.experience_count > 0 && (
                <span>
                  {i.experience_count} neighbor experience{i.experience_count === 1 ? "" : "s"}
                </span>
              )}
              {i.near_miss_count > 0 && (
                <span>
                  {i.near_miss_count} near-miss report{i.near_miss_count === 1 ? "" : "s"}
                </span>
              )}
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
