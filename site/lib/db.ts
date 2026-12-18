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

export interface Report {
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

export interface ReportMedia {
  id: number;
  report_id: number;
  url: string;
  media_type: "photo" | "video";
}

export interface Experience {
  id: number;
  report_id: number;
  author_name: string;
  body: string;
  near_miss: boolean;
  created_at: string;
}
