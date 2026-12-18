import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { CONTRIBUTING_FACTORS, OUTCOMES, TIME_OF_DAY } from "@/lib/incidentTypes";
import { checkRateLimit, clientIp } from "@/lib/rateLimit";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { allowed } = await checkRateLimit(clientIp(request), "experiences", 10, 60 * 60);
  if (!allowed) {
    return NextResponse.json({ error: "Too many experiences submitted -- try again in a bit." }, { status: 429 });
  }

  const { id } = await params;
  const body = await request.json();
  const { author_name, body: text, outcome, contributing_factor, incident_date, time_of_day } = body;

  if (!author_name?.trim() || !text?.trim()) {
    return NextResponse.json({ error: "author_name and body are required" }, { status: 400 });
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
  const [intersection] = (await db`SELECT id FROM intersections WHERE id = ${id}`) as unknown as { id: number }[];
  if (!intersection) return NextResponse.json({ error: "Intersection not found" }, { status: 404 });

  const [experience] = (await db`
    INSERT INTO experiences (intersection_id, author_name, body, outcome, contributing_factor, incident_date, time_of_day)
    VALUES (${id}, ${author_name}, ${text}, ${outcome || "collision"}, ${contributing_factor || null}, ${incident_date || null}, ${time_of_day || null})
    RETURNING id, author_name, body, outcome, contributing_factor, incident_date, time_of_day, created_at
  `) as unknown as {
    id: number;
    author_name: string;
    body: string;
    outcome: string;
    contributing_factor: string | null;
    incident_date: string | null;
    time_of_day: string | null;
    created_at: string;
  }[];

  return NextResponse.json({ experience }, { status: 201 });
}
