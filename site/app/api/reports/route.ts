import { NextResponse } from "next/server";
import { findOrCreateIntersection, sql } from "@/lib/db";
import { CONTRIBUTING_FACTORS, OUTCOMES, TIME_OF_DAY } from "@/lib/incidentTypes";
import { checkRateLimit, clientIp } from "@/lib/rateLimit";

export async function POST(request: Request) {
  const { allowed } = await checkRateLimit(clientIp(request), "reports", 5, 60 * 60);
  if (!allowed) {
    return NextResponse.json({ error: "Too many reports submitted -- try again in a bit." }, { status: 429 });
  }

  const body = await request.json();
  const {
    intersection_id,
    title,
    location_text,
    neighborhood,
    lat,
    lon,
    story,
    author_name,
    author_email,
    media,
    outcome,
    contributing_factor,
    incident_date,
    time_of_day,
  } = body;

  if (!title?.trim() || !story?.trim() || !author_name?.trim() || (!intersection_id && !location_text?.trim())) {
    return NextResponse.json(
      { error: "title, story, author_name, and either intersection_id or location_text are required" },
      { status: 400 }
    );
  }
  if (outcome && !OUTCOMES.some((o) => o.value === outcome)) {
    return NextResponse.json({ error: "Invalid outcome" }, { status: 400 });
  }
  if (contributing_factor && !CONTRIBUTING_FACTORS.some((f) => f.value === contributing_factor)) {
    return NextResponse.json({ error: "Invalid contributing_factor" }, { status: 400 });
  }
  if (time_of_day && !TIME_OF_DAY.some((t) => t.value === time_of_day)) {
    return NextResponse.json({ error: "Invalid time_of_day" }, { status: 400 });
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
    INSERT INTO reports (
      intersection_id, title, story, author_name, author_email,
      outcome, contributing_factor, incident_date, time_of_day
    )
    VALUES (
      ${intersection.id}, ${title}, ${story}, ${author_name}, ${author_email ?? null},
      ${outcome || "collision"}, ${contributing_factor || null}, ${incident_date || null}, ${time_of_day || null}
    )
    RETURNING id, intersection_id, title, story, author_name, outcome, contributing_factor, incident_date, time_of_day, created_at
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
