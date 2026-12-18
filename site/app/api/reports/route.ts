import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET() {
  const db = sql();
  const reports = await db`
    SELECT
      r.id, r.title, r.location_text, r.neighborhood, r.lat, r.lon, r.created_at,
      COUNT(DISTINCT e.id)::int AS experience_count,
      COUNT(DISTINCT e.id) FILTER (WHERE e.near_miss)::int AS near_miss_count,
      COUNT(DISTINCT m.id)::int AS media_count
    FROM reports r
    LEFT JOIN experiences e ON e.report_id = r.id
    LEFT JOIN report_media m ON m.report_id = r.id
    GROUP BY r.id
    ORDER BY r.created_at DESC
  `;
  return NextResponse.json({ reports });
}

export async function POST(request: Request) {
  const body = await request.json();
  const { title, location_text, neighborhood, lat, lon, story, author_name, author_email, media } = body;

  if (!title?.trim() || !location_text?.trim() || !story?.trim() || !author_name?.trim()) {
    return NextResponse.json(
      { error: "title, location_text, story, and author_name are all required" },
      { status: 400 }
    );
  }

  const db = sql();
  const [report] = (await db`
    INSERT INTO reports (title, location_text, neighborhood, lat, lon, story, author_name, author_email)
    VALUES (${title}, ${location_text}, ${neighborhood ?? null}, ${lat ?? null}, ${lon ?? null}, ${story}, ${author_name}, ${author_email ?? null})
    RETURNING id, title, location_text, neighborhood, lat, lon, story, author_name, created_at
  `) as unknown as { id: number }[];

  const mediaItems: { url: string; media_type: string }[] = Array.isArray(media) ? media : [];
  for (const item of mediaItems) {
    if (!item?.url || !["photo", "video"].includes(item.media_type)) continue;
    await db`
      INSERT INTO report_media (report_id, url, media_type)
      VALUES (${report.id}, ${item.url}, ${item.media_type})
    `;
  }

  return NextResponse.json({ report }, { status: 201 });
}
