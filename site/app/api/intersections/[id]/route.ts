import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = sql();
  const [intersection] = (await db`SELECT * FROM intersections WHERE id = ${id}`) as unknown as Record<
    string,
    unknown
  >[];
  if (!intersection) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ intersection });
}
