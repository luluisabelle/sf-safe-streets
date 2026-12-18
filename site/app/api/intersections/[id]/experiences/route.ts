import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { INCIDENT_TYPES, TIME_OF_DAY } from "@/lib/incidentTypes";
import { checkRateLimit, clientIp } from "@/lib/rateLimit";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { allowed } = await checkRateLimit(clientIp(request), "experiences", 10, 60 * 60);
  if (!allowed) {
    return NextResponse.json({ error: "Too many experiences submitted -- try again in a bit." }, { status: 429 });
  }

  const { id } = await params;
  const body = await request.json();
  const { author_name, body: text, incident_type, incident_date, time_of_day } = body;

  if (!author_name?.trim() || !text?.trim()) {
    return NextResponse.json({ error: "author_name and body are required" }, { status: 400 });
  }
  if (incident_type && !INCIDENT_TYPES.some((t) => t.value === incident_type)) {
    return NextResponse.json({ error: "Invalid incident_type" }, { status: 400 });
  }
  if (time_of_day && !TIME_OF_DAY.some((t) => t.value === time_of_day)) {
    return NextResponse.json({ error: "Invalid time_of_day" }, { status: 400 });
  }

  const db = sql();
  const [intersection] = (await db`SELECT id FROM intersections WHERE id = ${id}`) as unknown as { id: number }[];
  if (!intersection) return NextResponse.json({ error: "Intersection not found" }, { status: 404 });

  // near_miss is derived from incident_type, not a separate checkbox --
  // one source of truth for "was this a near-miss" across reports and experiences.
  const [experience] = (await db`
    INSERT INTO experiences (intersection_id, author_name, body, near_miss, incident_type, incident_date, time_of_day)
    VALUES (${id}, ${author_name}, ${text}, ${incident_type === "near_miss"}, ${incident_type ?? null}, ${incident_date || null}, ${time_of_day || null})
    RETURNING id, author_name, body, near_miss, incident_type, incident_date, time_of_day, created_at
  `) as unknown as {
    id: number;
    author_name: string;
    body: string;
    near_miss: boolean;
    incident_type: string | null;
    incident_date: string | null;
    time_of_day: string | null;
    created_at: string;
  }[];

  return NextResponse.json({ experience }, { status: 201 });
}
