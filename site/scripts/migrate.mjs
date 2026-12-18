// One-off schema setup for the bulletin board. Run with:
//   npx dotenv -e .env.local -- node scripts/migrate.mjs
import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL);

async function main() {
  await sql`
    CREATE TABLE IF NOT EXISTS reports (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      location_text TEXT NOT NULL,
      neighborhood TEXT,
      lat DOUBLE PRECISION,
      lon DOUBLE PRECISION,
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
      report_id INTEGER NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
      author_name TEXT NOT NULL,
      body TEXT NOT NULL,
      near_miss BOOLEAN NOT NULL DEFAULT false,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `;

  await sql`CREATE INDEX IF NOT EXISTS reports_neighborhood_idx ON reports (neighborhood)`;
  await sql`CREATE INDEX IF NOT EXISTS experiences_report_id_idx ON experiences (report_id)`;
  await sql`CREATE INDEX IF NOT EXISTS report_media_report_id_idx ON report_media (report_id)`;

  console.log("migration complete");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
