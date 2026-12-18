// TypeScript port of tools/crash_tools.py, for the web chat route.
// Same logic, validated against the same notebook -- kept here rather than
// shelling out to Python because Vercel's Next.js functions run on Node.
// Known tradeoff: two implementations to keep in sync. See the journal
// entry for this day for the reasoning.

import { escapeSoqlString, fetchDataset } from "./datasf";

const SEVERITY_WEIGHT: Record<string, number> = {
  Fatal: 5,
  "Injury (Severe)": 3,
  "Injury (Other Visible)": 2,
  "Injury (Complaint of Pain)": 1,
};

// "pedestrian" is NOT just type_of_collision='Vehicle/Pedestrian' -- that field
// records the collision's primary mechanic (e.g. a vehicle rear-ending another
// vehicle), which is a DIFFERENT thing from whether a pedestrian was also hit.
// A real pedestrian injury can sit on a crash classified as "Rear End" or
// "Broadside". mviw='Pedestrian' (motor vehicle involved with) is the field
// that actually flags pedestrian involvement, and is a bigger, more complete
// set than type_of_collision alone. Confirmed against the Mission since 2021:
// type_of_collision caught 287 crashes, mviw caught 394 -- 122 real
// pedestrian-involved crashes were silently missing under the old filter.
// "bicycle" has no type_of_collision analog at all -- mviw='Bicycle' is the
// only signal (verified: no 'Vehicle/Bicycle' value exists in the data citywide).
const MODE_PREDICATES: Record<string, string> = {
  pedestrian: "(type_of_collision='Vehicle/Pedestrian' OR mviw='Pedestrian')",
  bicycle: "mviw='Bicycle'",
  vehicle: "mviw NOT IN ('Pedestrian', 'Bicycle')",
};

// analysis_neighborhood is a controlled vocabulary in the source data (41
// values, confirmed against the live dataset) -- validating against it here
// means a misspelled or invented neighborhood name fails loudly as a tool
// error the model can correct, instead of silently returning zero rows.
export const SF_NEIGHBORHOODS = new Set([
  "Bayview Hunters Point", "Bernal Heights", "Castro/Upper Market", "Chinatown",
  "Excelsior", "Financial District/South Beach", "Glen Park", "Golden Gate Park",
  "Haight Ashbury", "Hayes Valley", "Inner Richmond", "Inner Sunset", "Japantown",
  "Lakeshore", "Lincoln Park", "Lone Mountain/USF", "Marina", "McLaren Park",
  "Mission", "Mission Bay", "Nob Hill", "Noe Valley", "North Beach",
  "Oceanview/Merced/Ingleside", "Outer Mission", "Outer Richmond", "Pacific Heights",
  "Portola", "Potrero Hill", "Presidio", "Presidio Heights", "Russian Hill",
  "Seacliff", "South of Market", "Sunset/Parkside", "Tenderloin", "Treasure Island",
  "Twin Peaks", "Visitacion Valley", "West of Twin Peaks", "Western Addition",
]);

interface CrashRow {
  unique_id: string;
  primary_rd: string;
  secondary_rd: string;
  collision_date: string;
  collision_severity: string;
  vz_pcf_description: string;
  lighting: string;
  cnn_sgmt_fkey?: string;
  tb_latitude?: string;
  tb_longitude?: string;
}

function normalizeIntersection(row: CrashRow): string {
  const { primary_rd: a, secondary_rd: b } = row;
  if (!b) return a;
  return [a, b].sort().join(" & ");
}

function whereClause(neighborhood: string, mode: string, startDate: string, endDate: string): string {
  const predicate = MODE_PREDICATES[mode];
  if (!predicate) {
    throw new Error(`mode must be one of ${Object.keys(MODE_PREDICATES)}`);
  }
  if (!SF_NEIGHBORHOODS.has(neighborhood)) {
    throw new Error(
      `${JSON.stringify(neighborhood)} is not a recognized San Francisco neighborhood name. ` +
        `Valid names: ${[...SF_NEIGHBORHOODS].sort().join(", ")}`
    );
  }
  return (
    `analysis_neighborhood='${neighborhood}' AND ${predicate} ` +
    `AND collision_date >= '${startDate}' AND collision_date <= '${endDate}'`
  );
}

async function scopedCrashes(neighborhood: string, mode: string, startDate: string, endDate: string) {
  const where = whereClause(neighborhood, mode, startDate, endDate);
  const rows = (await fetchDataset("crashes_injury", { where, limit: 5000 })) as unknown as CrashRow[];
  return rows.map((r) => ({
    ...r,
    loc: normalizeIntersection(r),
    sevWeight: SEVERITY_WEIGHT[r.collision_severity] ?? 1,
  }));
}

export async function getCrashes(args: {
  neighborhood: string;
  start_date: string;
  end_date: string;
  mode?: string;
}) {
  const mode = args.mode ?? "pedestrian";
  const rows = await scopedCrashes(args.neighborhood, mode, args.start_date, args.end_date);
  const sorted = [...rows].sort((a, b) => (a.collision_date < b.collision_date ? 1 : -1));
  const records = sorted.slice(0, 50);
  return {
    neighborhood: args.neighborhood,
    mode,
    start_date: args.start_date,
    end_date: args.end_date,
    total_count: rows.length,
    returned_count: records.length,
    truncated: rows.length > records.length,
    crashes: records.map((r) => ({
      date: r.collision_date.slice(0, 10),
      location: r.loc,
      severity: r.collision_severity,
      primary_collision_factor: r.vz_pcf_description,
      lighting: r.lighting,
    })),
  };
}

export async function topIntersections(args: {
  neighborhood: string;
  start_date: string;
  end_date: string;
  mode?: string;
  n?: number;
}) {
  const mode = args.mode ?? "pedestrian";
  const n = args.n ?? 5;
  const rows = await scopedCrashes(args.neighborhood, mode, args.start_date, args.end_date);

  const byLoc = new Map<
    string,
    { crash_count: number; severity_score: number; latSum: number; lonSum: number; coordCount: number }
  >();
  for (const r of rows) {
    const entry = byLoc.get(r.loc) ?? {
      crash_count: 0,
      severity_score: 0,
      latSum: 0,
      lonSum: 0,
      coordCount: 0,
    };
    entry.crash_count += 1;
    entry.severity_score += r.sevWeight;
    const lat = parseFloat(r.tb_latitude ?? "");
    const lon = parseFloat(r.tb_longitude ?? "");
    if (!Number.isNaN(lat) && !Number.isNaN(lon)) {
      entry.latSum += lat;
      entry.lonSum += lon;
      entry.coordCount += 1;
    }
    byLoc.set(r.loc, entry);
  }
  const locations = [...byLoc.entries()]
    .sort((a, b) => b[1].severity_score - a[1].severity_score)
    .slice(0, n)
    .map(([location, stats]) => ({
      location,
      crash_count: stats.crash_count,
      severity_score: stats.severity_score,
      // centroid of crash coordinates at this location -- a rough stand-in
      // for the intersection's position, used only for map display.
      lat: stats.coordCount > 0 ? Number((stats.latSum / stats.coordCount).toFixed(6)) : null,
      lon: stats.coordCount > 0 ? Number((stats.lonSum / stats.coordCount).toFixed(6)) : null,
    }));

  return {
    neighborhood: args.neighborhood,
    mode,
    start_date: args.start_date,
    end_date: args.end_date,
    scoring_note: "severity-weighted: fatal=5, severe=3, other_visible=2, complaint_of_pain=1",
    locations,
  };
}

// get_crashes caps individual records at 50, so a model asked e.g. "how
// many were minor-injury-only" can't just count the records it was handed
// once the real total exceeds that cap. This tallies every matching
// crash, already aggregated.
export async function severityBreakdown(args: {
  neighborhood: string;
  start_date: string;
  end_date: string;
  mode?: string;
}) {
  const mode = args.mode ?? "pedestrian";
  const rows = await scopedCrashes(args.neighborhood, mode, args.start_date, args.end_date);
  const bySeverity: Record<string, number> = {};
  for (const r of rows) {
    bySeverity[r.collision_severity] = (bySeverity[r.collision_severity] ?? 0) + 1;
  }
  return {
    neighborhood: args.neighborhood,
    mode,
    start_date: args.start_date,
    end_date: args.end_date,
    total_count: rows.length,
    by_severity: bySeverity,
  };
}

function normKey(x: string | undefined): string | null {
  if (!x) return null;
  const n = parseInt(x, 10);
  return Number.isNaN(n) ? null : String(n);
}

export async function isOnHighInjuryNetwork(args: {
  neighborhood: string;
  start_date: string;
  end_date: string;
  location: string;
  mode?: string;
}) {
  const mode = args.mode ?? "pedestrian";
  const rows = await scopedCrashes(args.neighborhood, mode, args.start_date, args.end_date);
  const atLocation = rows.filter((r) => r.loc === args.location);

  if (atLocation.length === 0) {
    return {
      location: args.location,
      crashes_in_scope: 0,
      note: "No crashes matched this location string in this scope -- check spelling/scope.",
    };
  }

  const hinRows = (await fetchDataset("high_injury_network_2022", { limit: 50000 })) as unknown as {
    cnn_sgmt_pkey: string;
  }[];
  const hinKeys = new Set(hinRows.map((r) => normKey(r.cnn_sgmt_pkey)).filter(Boolean));

  let hasKeyCount = 0;
  let matchedCount = 0;
  for (const r of atLocation) {
    const key = normKey(r.cnn_sgmt_fkey);
    if (key) {
      hasKeyCount += 1;
      if (hinKeys.has(key)) matchedCount += 1;
    }
  }

  return {
    location: args.location,
    crashes_in_scope: atLocation.length,
    crashes_with_a_segment_id: hasKeyCount,
    confirmed_on_2022_hin: matchedCount,
    unknown_no_segment_id: atLocation.length - hasKeyCount,
    caveat:
      "Confirmation is only possible for crashes with a CNN segment ID. " +
      "A crash with no segment ID is unknown, not 'not on the HIN' -- do not report it as off-network.",
  };
}

export interface IntersectionSuggestion {
  location: string;
  lat: number;
  lon: number;
  neighborhood: string | null;
}

// Powers the bulletin board's intersection autocomplete from our own
// already-licensed DataSF data, instead of a third-party geocoder --
// Nominatim's usage policy explicitly forbids client-side autocomplete
// against its public API, so that path was never an option.
export async function searchIntersections(query: string): Promise<IntersectionSuggestion[]> {
  const trimmed = query.trim();
  if (trimmed.length < 3) return [];

  // "16th st" (one street so far) needs a different query shape than
  // "frederick & st" (two streets, second one still partial) -- a single
  // substring match against either field can't satisfy both terms at once,
  // since primary_rd/secondary_rd each hold exactly one street name, never
  // both. Split on common separators and, if there are two non-trivial
  // parts, require one field to match each (in either order).
  const parts = trimmed
    .split(/\s*(?:&|\/|,| and )\s*/i)
    .map((p) => p.trim())
    .filter((p) => p.length >= 2);

  let where: string;
  if (parts.length >= 2) {
    const [a, b] = parts.map((p) => escapeSoqlString(p.toUpperCase()));
    where =
      `(upper(primary_rd) like '%${a}%' AND upper(secondary_rd) like '%${b}%') OR ` +
      `(upper(primary_rd) like '%${b}%' AND upper(secondary_rd) like '%${a}%')`;
  } else {
    const escaped = escapeSoqlString(trimmed.toUpperCase());
    where = `upper(primary_rd) like '%${escaped}%' OR upper(secondary_rd) like '%${escaped}%'`;
  }
  const rows = (await fetchDataset("crashes_injury", {
    where,
    select: "primary_rd,secondary_rd,tb_latitude,tb_longitude,analysis_neighborhood",
    limit: 1000,
  })) as unknown as {
    primary_rd: string;
    secondary_rd?: string;
    tb_latitude?: string;
    tb_longitude?: string;
    analysis_neighborhood?: string;
  }[];

  const byLoc = new Map<
    string,
    { crashCount: number; latSum: number; lonSum: number; coordCount: number; neighborhoodCounts: Map<string, number> }
  >();

  for (const r of rows) {
    const loc = normalizeIntersection(r as CrashRow);
    const entry =
      byLoc.get(loc) ?? { crashCount: 0, latSum: 0, lonSum: 0, coordCount: 0, neighborhoodCounts: new Map() };
    entry.crashCount += 1;
    const lat = parseFloat(r.tb_latitude ?? "");
    const lon = parseFloat(r.tb_longitude ?? "");
    if (!Number.isNaN(lat) && !Number.isNaN(lon)) {
      entry.latSum += lat;
      entry.lonSum += lon;
      entry.coordCount += 1;
    }
    if (r.analysis_neighborhood) {
      entry.neighborhoodCounts.set(r.analysis_neighborhood, (entry.neighborhoodCounts.get(r.analysis_neighborhood) ?? 0) + 1);
    }
    byLoc.set(loc, entry);
  }

  const suggestions: (IntersectionSuggestion & { crashCount: number })[] = [];
  for (const [location, entry] of byLoc.entries()) {
    if (entry.coordCount === 0) continue;
    const mostCommonNeighborhood =
      [...entry.neighborhoodCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
    suggestions.push({
      location,
      lat: Number((entry.latSum / entry.coordCount).toFixed(6)),
      lon: Number((entry.lonSum / entry.coordCount).toFixed(6)),
      neighborhood: mostCommonNeighborhood,
      crashCount: entry.crashCount,
    });
  }

  // Most-reported intersections first -- deterministic and more useful than
  // "whatever order Socrata happened to return rows in," which is what
  // silently dropped a real intersection (Frederick & Stanyan) below an
  // 8-item cap on a street with 30+ distinct cross streets.
  return suggestions
    .sort((a, b) => b.crashCount - a.crashCount)
    .slice(0, 15)
    .map(({ crashCount: _crashCount, ...s }) => s);
}
