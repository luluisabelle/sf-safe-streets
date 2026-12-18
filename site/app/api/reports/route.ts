import { NextResponse } from "next/server";
import { findOrCreateIntersection, sql } from "@/lib/db";

export async function POST(request: Request) {
  const body = await request.json();
  const { intersection_id, title, location_text, neighborhood, lat, lon, story, author_name, author_email, media } =
    body;

  if (!title?.trim() || !story?.trim() || !author_name?.trim() || (!intersection_id && !location_text?.trim())) {
    return NextResponse.json(
      { error: "title, story, author_name, and either intersection_id or location_text are required" },
      { status: 400 }
    );
  }

  const db = sql();
  let intersection;
  if (intersection_id) {
    const [existing] = (await db`SELECT * FROM intersections WHERE id = ${intersection_id}`) as unknown as {
      id: number;
    }[];
    if (!existing) return NextResponse.json({ error: "Intersection not found" }, { status: 404 });
    intersection = existing;
  } else {
    intersection = await findOrCreateIntersection({
      location_text,
      neighborhood: neighborhood ?? null,
      lat: lat ?? null,
      lon: lon ?? null,
    });
  }

  const [report] = (await db`
    INSERT INTO reports (intersection_id, title, story, author_name, author_email)
    VALUES (${intersection.id}, ${title}, ${story}, ${author_name}, ${author_email ?? null})
    RETURNING id, intersection_id, title, story, author_name, created_at
  `) as unknown as { id: number; intersection_id: number }[];

  const mediaItems: { url: string; media_type: string }[] = Array.isArray(media) ? media : [];
  for (const item of mediaItems) {
    if (!item?.url || !["photo", "video"].includes(item.media_type)) continue;
    await db`
      INSERT INTO report_media (report_id, url, media_type)
      VALUES (${report.id}, ${item.url}, ${item.media_type})
    `;
  }

  return NextResponse.json({ report, intersection }, { status: 201 });
}
