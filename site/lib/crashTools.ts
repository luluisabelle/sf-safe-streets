// TypeScript port of tools/crash_tools.py, for the web chat route.
// Same logic, validated against the same notebook -- kept here rather than
// shelling out to Python because Vercel's Next.js functions run on Node.
// Known tradeoff: two implementations to keep in sync. See the journal
// entry for this day for the reasoning.

import { fetchDataset } from "./datasf";

const SEVERITY_WEIGHT: Record<string, number> = {
  Fatal: 5,
  "Injury (Severe)": 3,
  "Injury (Other Visible)": 2,
  "Injury (Complaint of Pain)": 1,
};

const SUPPORTED_MODES: Record<string, string> = {
  pedestrian: "Vehicle/Pedestrian",
};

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
  const collisionType = SUPPORTED_MODES[mode];
  if (!collisionType) {
    throw new Error(`mode must be one of ${Object.keys(SUPPORTED_MODES)} (narrow scope for now)`);
  }
  return (
    `analysis_neighborhood='${neighborhood}' AND type_of_collision='${collisionType}' ` +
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

  const byLoc = new Map<string, { crash_count: number; severity_score: number }>();
  for (const r of rows) {
    const entry = byLoc.get(r.loc) ?? { crash_count: 0, severity_score: 0 };
    entry.crash_count += 1;
    entry.severity_score += r.sevWeight;
    byLoc.set(r.loc, entry);
  }
  const locations = [...byLoc.entries()]
    .sort((a, b) => b[1].severity_score - a[1].severity_score)
    .slice(0, n)
    .map(([location, stats]) => ({ location, ...stats }));

  return {
    neighborhood: args.neighborhood,
    mode,
    start_date: args.start_date,
    end_date: args.end_date,
    scoring_note: "severity-weighted: fatal=5, severe=3, other_visible=2, complaint_of_pain=1",
    locations,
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
