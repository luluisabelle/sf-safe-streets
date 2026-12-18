// One-off schema setup for the bulletin board. Run with:
//   npx dotenv -e .env.local -- node scripts/migrate.mjs
//
// Schema v2: the intersection is the primary entity. Multiple reports and
// experiences can live under one intersection instead of each report
// carrying its own copy of location/neighborhood/lat/lon.
import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL);

async function main() {
  // v1 -> v2: intersection became the primary entity. The only rows in these
  // tables were test data from development, so we drop and recreate rather
  // than writing a data migration.
  await sql`DROP TABLE IF EXISTS report_media`;
  await sql`DROP TABLE IF EXISTS experiences`;
  await sql`DROP TABLE IF EXISTS reports`;
  await sql`DROP TABLE IF EXISTS intersections`;

  await sql`
    CREATE TABLE IF NOT EXISTS intersections (
      id SERIAL PRIMARY KEY,
      location_text TEXT NOT NULL,
      location_key TEXT NOT NULL UNIQUE,
      neighborhood TEXT,
      lat DOUBLE PRECISION,
      lon DOUBLE PRECISION,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS reports (
      id SERIAL PRIMARY KEY,
      intersection_id INTEGER NOT NULL REFERENCES intersections(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      story TEXT NOT NULL,
      author_name TEXT NOT NULL,
      author_email TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS report_media (
      id SERIAL PRIMARY KEY,
      report_id INTEGER NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
      url TEXT NOT NULL,
      media_type TEXT NOT NULL CHECK (media_type IN ('photo', 'video')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS experiences (
      id SERIAL PRIMARY KEY,
      intersection_id INTEGER NOT NULL REFERENCES intersections(id) ON DELETE CASCADE,
      author_name TEXT NOT NULL,
      body TEXT NOT NULL,
      near_miss BOOLEAN NOT NULL DEFAULT false,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `;

  await sql`CREATE INDEX IF NOT EXISTS reports_intersection_id_idx ON reports (intersection_id)`;
  await sql`CREATE INDEX IF NOT EXISTS experiences_intersection_id_idx ON experiences (intersection_id)`;
  await sql`CREATE INDEX IF NOT EXISTS report_media_report_id_idx ON report_media (report_id)`;

  console.log("migration complete");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
