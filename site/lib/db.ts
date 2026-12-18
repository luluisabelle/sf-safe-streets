// Lazy initialization -- calling neon() at module load time would crash
// `next build` before DATABASE_URL is set (e.g. first deploy before the
// Neon integration provisions it). See Vercel's storage guidance on this.
import { neon } from "@neondatabase/serverless";

let _sql: ReturnType<typeof neon> | null = null;

export function sql() {
  if (!_sql) {
    if (!process.env.DATABASE_URL) {
      throw new Error("DATABASE_URL is not set -- the Neon integration may not be connected.");
    }
    _sql = neon(process.env.DATABASE_URL);
  }
  return _sql;
}

export interface Intersection {
  id: number;
  location_text: string;
  location_key: string;
  neighborhood: string | null;
  lat: number | null;
  lon: number | null;
  created_at: string;
}

export interface Report {
  id: number;
  intersection_id: number;
  title: string;
  story: string;
  author_name: string;
  incident_type: string | null;
  near_miss: boolean;
  incident_date: string | null;
  time_of_day: string | null;
  created_at: string;
}

export interface ReportMedia {
  id: number;
  report_id: number;
  url: string;
  media_type: "photo" | "video";
}

export interface Experience {
  id: number;
  intersection_id: number;
  author_name: string;
  body: string;
  near_miss: boolean;
  incident_type: string | null;
  incident_date: string | null;
  time_of_day: string | null;
  created_at: string;
}

// Normalizes a location string so "Frederick St & Stanyan St" and
// "Stanyan St & Frederick St" (same place, different order) dedupe to the
// same intersection row. Deliberately does NOT strip street-type suffixes
// (St/Ave/Blvd/...) -- SF has numbered Avenues (Richmond/Sunset) and
// numbered Streets (Mission/Castro/etc.) that share a number but are
// different real streets (17th Ave != 17th St), so the suffix must stay
// part of the identity. This means a free-typed "frederick & stanyan"
// (no "St") won't dedupe against the canonical autocomplete-sourced text --
// an acceptable, honest gap given the UI already tells people free-typing
// an unlisted intersection is a fallback.
export function locationKey(locationText: string): string {
  const parts = locationText
    .toUpperCase()
    .split(/\s*(?:&|\/|,| AND )\s*/)
    .map((p) => p.trim())
    .filter(Boolean)
    .sort();
  return parts.join(" & ");
}

// Finds the existing intersection row for this location (by normalized key)
// or creates one. Keeps the first-seen location_text/neighborhood/lat/lon --
// later reports under the same intersection don't overwrite them.
export async function findOrCreateIntersection(input: {
  location_text: string;
  neighborhood: string | null;
  lat: number | null;
  lon: number | null;
}): Promise<Intersection> {
  const db = sql();
  const key = locationKey(input.location_text);

  const [existing] = (await db`
    SELECT * FROM intersections WHERE location_key = ${key}
  `) as unknown as Intersection[];
  if (existing) return existing;

  const [created] = (await db`
    INSERT INTO intersections (location_text, location_key, neighborhood, lat, lon)
    VALUES (${input.location_text}, ${key}, ${input.neighborhood}, ${input.lat}, ${input.lon})
    ON CONFLICT (location_key) DO UPDATE SET location_key = EXCLUDED.location_key
    RETURNING *
  `) as unknown as Intersection[];
  return created;
}
