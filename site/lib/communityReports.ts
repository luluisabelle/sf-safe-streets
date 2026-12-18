// Lets the chat assistant see the bulletin board -- self-reported
// community data, kept strictly separate from the official DataSF counts
// in crashTools.ts. No tool here ever merges a report/experience count
// into a crash count; the model is told explicitly (see geminiChat.ts's
// system prompt) to report them side by side, labeled by source.
import { SF_NEIGHBORHOODS } from "./crashTools";
import { locationKey, sql } from "./db";

interface IntersectionRow {
  intersection_id: number;
  location_text: string;
  neighborhood: string | null;
  report_count: number;
  experience_count: number;
  near_miss_count: number;
}

export interface CommunityReportsResult {
  matches: Array<{
    intersection_id: number;
    location_text: string;
    neighborhood: string | null;
    report_count: number;
    experience_count: number;
    near_miss_count: number;
    sample_report_titles: string[];
  }>;
  total_report_count: number;
  total_experience_count: number;
  total_near_miss_count: number;
}

export async function getCommunityReports(args: {
  neighborhood?: string;
  intersection?: string;
}): Promise<CommunityReportsResult> {
  const { neighborhood, intersection } = args;
  if (!neighborhood && !intersection) {
    throw new Error("Provide at least one of neighborhood or intersection.");
  }
  if (neighborhood && !SF_NEIGHBORHOODS.has(neighborhood)) {
    throw new Error(
      `${JSON.stringify(neighborhood)} is not a recognized San Francisco neighborhood name. ` +
        `Valid names: ${[...SF_NEIGHBORHOODS].sort().join(", ")}`
    );
  }

  const db = sql();
  const rows = intersection
    ? ((await db`
        SELECT
          i.id AS intersection_id, i.location_text, i.neighborhood,
          COUNT(DISTINCT r.id)::int AS report_count,
          COUNT(DISTINCT e.id)::int AS experience_count,
          (COUNT(DISTINCT r.id) FILTER (WHERE r.outcome = 'near_miss') +
           COUNT(DISTINCT e.id) FILTER (WHERE e.outcome = 'near_miss'))::int AS near_miss_count
        FROM intersections i
        LEFT JOIN reports r ON r.intersection_id = i.id
        LEFT JOIN experiences e ON e.intersection_id = i.id
        WHERE i.location_key = ${locationKey(intersection)}
        GROUP BY i.id
      `) as unknown as IntersectionRow[])
    : ((await db`
        SELECT
          i.id AS intersection_id, i.location_text, i.neighborhood,
          COUNT(DISTINCT r.id)::int AS report_count,
          COUNT(DISTINCT e.id)::int AS experience_count,
          (COUNT(DISTINCT r.id) FILTER (WHERE r.outcome = 'near_miss') +
           COUNT(DISTINCT e.id) FILTER (WHERE e.outcome = 'near_miss'))::int AS near_miss_count
        FROM intersections i
        LEFT JOIN reports r ON r.intersection_id = i.id
        LEFT JOIN experiences e ON e.intersection_id = i.id
        WHERE i.neighborhood = ${neighborhood}
        GROUP BY i.id
        ORDER BY (COUNT(DISTINCT r.id) + COUNT(DISTINCT e.id)) DESC
      `) as unknown as IntersectionRow[]);

  const ids = rows.map((r) => r.intersection_id);
  const titleRows = ids.length
    ? ((await db`
        SELECT intersection_id, title FROM reports WHERE intersection_id = ANY(${ids}) ORDER BY created_at DESC
      `) as unknown as { intersection_id: number; title: string }[])
    : [];
  const titlesByIntersection = new Map<number, string[]>();
  for (const t of titleRows) {
    const list = titlesByIntersection.get(t.intersection_id) ?? [];
    if (list.length < 3) list.push(t.title);
    titlesByIntersection.set(t.intersection_id, list);
  }

  const matches = rows.map((r) => ({
    intersection_id: r.intersection_id,
    location_text: r.location_text,
    neighborhood: r.neighborhood,
    report_count: r.report_count,
    experience_count: r.experience_count,
    near_miss_count: r.near_miss_count,
    sample_report_titles: titlesByIntersection.get(r.intersection_id) ?? [],
  }));

  return {
    matches,
    total_report_count: matches.reduce((s, m) => s + m.report_count, 0),
    total_experience_count: matches.reduce((s, m) => s + m.experience_count, 0),
    total_near_miss_count: matches.reduce((s, m) => s + m.near_miss_count, 0),
  };
}
