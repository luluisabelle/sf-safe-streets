import { Fragment } from "react";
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
      (COUNT(DISTINCT r.id) FILTER (WHERE r.outcome = 'near_miss') +
       COUNT(DISTINCT e.id) FILTER (WHERE e.outcome = 'near_miss'))::int AS near_miss_count,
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
      <header className="grid items-end gap-x-12 gap-y-8 md:grid-cols-[minmax(0,1fr)_17rem]">
        <div>
          <h1 className="title">Neighborhood bulletin board</h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed opacity-80">
            This is where neighbors&apos; experiences live instead of getting lost in a long
            Facebook thread. Each board below is scoped to one intersection, so everything reported
            about it stays together.
          </p>
        </div>
        <div className="text-sm leading-relaxed">
          <p>
            <strong className="font-semibold">Everything here is self-reported</strong> — clearly
            separate from the official DataSF crash data used elsewhere on this site, never
            conflated with it.
          </p>
          <Link href="/board/new" className="btn mt-5">
            Report a dangerous intersection
          </Link>
        </div>
      </header>

      <form className="mt-12 flex" role="search">
        <input
          type="search"
          name="q"
          defaultValue={query}
          aria-label="Search by intersection or neighborhood"
          placeholder="Search by intersection or neighborhood, e.g. Frederick & Stanyan"
          className="field min-w-0 flex-1 text-ellipsis"
        />
        <button type="submit" className="btn">
          Search
        </button>
      </form>

      <div className="rows mt-12 border-t-2 border-foreground pt-5">
        {intersections.length === 0 && query && (
          <div>
            <p className="heading wrap-anywhere">No boards match “{query}”.</p>
            <Link
              href="/board"
              className="mt-3 inline-block underline underline-offset-4 hover:text-accent"
            >
              Clear search
            </Link>
          </div>
        )}
        {intersections.length === 0 && !query && (
          <p className="heading">No reports yet. Be the first to flag an intersection.</p>
        )}
        {intersections.map((i) => (
          <Link
            key={i.id}
            href={`/board/${i.id}`}
            className="group grid items-baseline gap-x-12 gap-y-3 md:grid-cols-[minmax(0,1fr)_17rem]"
          >
            <div>
              <h2 className="text-2xl leading-tight font-semibold tracking-tight text-balance transition-colors group-hover:text-accent md:text-3xl lg:text-4xl">
                {displayStreetName(i.location_text)
                  .split(/\s+&\s+/)
                  .map((street, n) => (
                    <Fragment key={n}>
                      {n > 0 && <span className="text-accent"> &amp; </span>}
                      {street}
                    </Fragment>
                  ))}
              </h2>
              {i.neighborhood && <p className="mt-1.5">{i.neighborhood}</p>}
            </div>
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
