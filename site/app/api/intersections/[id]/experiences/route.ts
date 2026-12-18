import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await request.json();
  const { author_name, body: text, near_miss } = body;

  if (!author_name?.trim() || !text?.trim()) {
    return NextResponse.json({ error: "author_name and body are required" }, { status: 400 });
  }

  const db = sql();
  const [intersection] = (await db`SELECT id FROM intersections WHERE id = ${id}`) as unknown as { id: number }[];
  if (!intersection) return NextResponse.json({ error: "Intersection not found" }, { status: 404 });

  const [experience] = (await db`
    INSERT INTO experiences (intersection_id, author_name, body, near_miss)
    VALUES (${id}, ${author_name}, ${text}, ${Boolean(near_miss)})
    RETURNING id, author_name, body, near_miss, created_at
  `) as unknown as { id: number; author_name: string; body: string; near_miss: boolean; created_at: string }[];

  return NextResponse.json({ experience }, { status: 201 });
}
