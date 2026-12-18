// One-off schema setup for the bulletin board. Run with:
//   npx dotenv -e .env.local -- node scripts/migrate.mjs
//
// This is a demo/portfolio project, not a production system with data
// worth preserving across schema changes -- so this script always reflects
// the CURRENT desired schema (drop + recreate) instead of accumulating a
// permanent history of ALTER statements. Re-run scripts/seed.mjs after.
import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL);

async function main() {
  await sql`DROP TABLE IF EXISTS report_media`;
  await sql`DROP TABLE IF EXISTS experiences`;
  await sql`DROP TABLE IF EXISTS reports`;
  await sql`DROP TABLE IF EXISTS intersections`;

  await sql`
    CREATE TABLE intersections (
      id SERIAL PRIMARY KEY,
      location_text TEXT NOT NULL,
      location_key TEXT NOT NULL UNIQUE,
      neighborhood TEXT,
      lat DOUBLE PRECISION,
      lon DOUBLE PRECISION,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `;

  // outcome/contributing_factor/time_of_day are reporter-picked (see
  // lib/incidentTypes.ts) -- never inferred by a model -- so the data view
  // can sort/filter on them reliably. outcome and contributing_factor are
  // deliberately separate columns, not one flat enum: outcome is "what
  // happened" (collision vs. near-miss), contributing_factor is an
  // optional guess at "why" (speeding, blocked crosswalk, ...) -- a near-
  // miss caused by speeding needs both, not a forced choice between them.
  await sql`
    CREATE TABLE reports (
      id SERIAL PRIMARY KEY,
      intersection_id INTEGER NOT NULL REFERENCES intersections(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      story TEXT NOT NULL,
      author_name TEXT NOT NULL,
      author_email TEXT,
      outcome TEXT NOT NULL DEFAULT 'collision',
      contributing_factor TEXT,
      incident_date DATE,
      time_of_day TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `;

  await sql`
    CREATE TABLE report_media (
      id SERIAL PRIMARY KEY,
      report_id INTEGER NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
      url TEXT NOT NULL,
      media_type TEXT NOT NULL CHECK (media_type IN ('photo', 'video')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `;

  await sql`
    CREATE TABLE experiences (
      id SERIAL PRIMARY KEY,
      intersection_id INTEGER NOT NULL REFERENCES intersections(id) ON DELETE CASCADE,
      author_name TEXT NOT NULL,
      body TEXT NOT NULL,
      outcome TEXT NOT NULL DEFAULT 'collision',
      contributing_factor TEXT,
      incident_date DATE,
      time_of_day TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `;

  await sql`CREATE INDEX reports_intersection_id_idx ON reports (intersection_id)`;
  await sql`CREATE INDEX experiences_intersection_id_idx ON experiences (intersection_id)`;
  await sql`CREATE INDEX report_media_report_id_idx ON report_media (report_id)`;

  // Backs a simple per-IP rate limit on public write endpoints (see
  // lib/rateLimit.ts). Not dropped on rerun like the tables above -- it's
  // a log, not demo content, and wiping it on every reseed would defeat
  // the point.
  await sql`
    CREATE TABLE IF NOT EXISTS rate_limit_log (
      id SERIAL PRIMARY KEY,
      ip TEXT NOT NULL,
      route TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS rate_limit_log_lookup_idx ON rate_limit_log (ip, route, created_at)`;

  console.log("migration complete");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
