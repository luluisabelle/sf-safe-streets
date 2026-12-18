import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = sql();

  const [report] = (await db`SELECT * FROM reports WHERE id = ${id}`) as unknown as Record<string, unknown>[];
  if (!report) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const media = await db`SELECT id, url, media_type FROM report_media WHERE report_id = ${id} ORDER BY created_at ASC`;
  const experiences = await db`
    SELECT id, author_name, body, near_miss, created_at
    FROM experiences WHERE report_id = ${id} ORDER BY created_at ASC
  `;

  return NextResponse.json({ report, media, experiences });
}
