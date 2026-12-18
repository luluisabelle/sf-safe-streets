import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { isOnHighInjuryNetwork, topIntersections } from "@/lib/crashTools";
import { contributingFactorLabel, outcomeLabel } from "@/lib/incidentTypes";

// The Neon driver returns DATE columns as native Date objects, not plain
// "YYYY-MM-DD" strings -- interpolating one directly into the prompt would
// print a verbose Date#toString() instead of a clean date.
function isoDate(value: string | Date | null): string | null {
  if (value == null) return null;
  return value instanceof Date ? value.toISOString().slice(0, 10) : value;
}

// Reconciles two sources explicitly, never blending them into one number:
// official DataSF crash stats (computed the same way the chat tool computes
// them -- code does the math, not the model) and self-reported community
// evidence from the bulletin board -- every report and experience posted
// under this intersection, counted here, not estimated by the model.
// Claude/Gemini's job is only to write the letter around numbers it's
// handed, already labeled by source.
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "GEMINI_API_KEY is not configured." }, { status: 500 });

  const { id } = await params;
  const db = sql();
  const [intersection] = (await db`SELECT * FROM intersections WHERE id = ${id}`) as unknown as {
    id: number;
    location_text: string;
    neighborhood: string | null;
  }[];
  if (!intersection) return NextResponse.json({ error: "Intersection not found" }, { status: 404 });

  const reports = (await db`
    SELECT title, story, author_name, outcome, contributing_factor, incident_date, created_at
    FROM reports WHERE intersection_id = ${id} ORDER BY created_at ASC
  `) as unknown as { title: string; story: string; author_name: string; outcome: string; contributing_factor: string | null; incident_date: string | null }[];
  const experiences = (await db`
    SELECT author_name, body, outcome, contributing_factor, incident_date, created_at
    FROM experiences WHERE intersection_id = ${id} ORDER BY created_at ASC
  `) as unknown as { author_name: string; body: string; outcome: string; contributing_factor: string | null; incident_date: string | null }[];
  const nearMissCount =
    reports.filter((r) => r.outcome === "near_miss").length + experiences.filter((e) => e.outcome === "near_miss").length;

  let officialContext = "No official neighborhood was specified for this intersection, so no DataSF cross-reference is available.";
  if (intersection.neighborhood) {
    try {
      const today = new Date();
      const fiveYearsAgo = new Date(today.getFullYear() - 5, 0, 1);
      const lastFullYear = new Date(today.getFullYear() - 1, 11, 31);
      const startDate = fiveYearsAgo.toISOString().slice(0, 10);
      const endDate = lastFullYear.toISOString().slice(0, 10);

      const top = await topIntersections({ neighborhood: intersection.neighborhood, start_date: startDate, end_date: endDate, n: 10 });
      const match = top.locations.find((l) =>
        l.location.toLowerCase().includes(intersection.location_text.toLowerCase().split(/[&,]/)[0].trim())
      );
      if (match) {
        const hin = await isOnHighInjuryNetwork({
          neighborhood: intersection.neighborhood,
          start_date: startDate,
          end_date: endDate,
          location: match.location,
        });
        officialContext = `Official DataSF records (${startDate} to ${endDate}, pedestrian crashes) for ${match.location}: ${match.crash_count} recorded crashes, severity-weighted score ${match.severity_score}. High Injury Network status: ${hin.confirmed_on_2022_hin} confirmed on the 2022 HIN, ${hin.unknown_no_segment_id} unknown (no segment ID -- NOT the same as "not on the network").`;
      } else {
        officialContext = `This location was not found among the top-ranked pedestrian crash locations in ${intersection.neighborhood} in official DataSF records for ${startDate} to ${endDate}. That may mean it's genuinely lower-crash by official counts, or that near-misses and minor incidents here simply aren't captured by official data -- both are worth stating honestly.`;
      }
    } catch (e) {
      officialContext = `Could not cross-reference official data: ${e instanceof Error ? e.message : String(e)}`;
    }
  }

  const prompt = `Draft a respectful, factual letter from a neighborhood resident to a San Francisco
district supervisor or SFMTA, asking them to look into safety at this intersection.

Rules:
- Clearly separate TWO kinds of evidence and never blend their numbers together: official
  DataSF crash records, and self-reported community evidence from a neighborhood bulletin board
  (both full reports and shorter added experiences). Say explicitly that the community evidence
  is self-reported, not verified official data.
- Do not invent or round any number. Use only the exact figures given below.
- Tone: factual and specific, not alarmist. This goes to an elected official's office.
- End with a clear, concrete ask (e.g. a traffic safety review of the intersection).

OFFICIAL DATA:
${officialContext}

INTERSECTION: ${intersection.location_text}

COMMUNITY REPORTS (${reports.length} total, ${nearMissCount} total near-misses across all reports and experiences below):
${
  reports
    .map(
      (r) =>
        `- "${r.title}" by ${r.author_name}${isoDate(r.incident_date) ? ` (${isoDate(r.incident_date)})` : ""} [${outcomeLabel(r.outcome)}${r.contributing_factor ? `, ${contributingFactorLabel(r.contributing_factor)}` : ""}]: ${r.story}`
    )
    .join("\n") || "(none yet)"
}

ADDITIONAL NEIGHBOR EXPERIENCES (${experiences.length} total):
${
  experiences
    .map(
      (e) =>
        `- ${e.author_name}${isoDate(e.incident_date) ? ` (${isoDate(e.incident_date)})` : ""} [${outcomeLabel(e.outcome)}${e.contributing_factor ? `, ${contributingFactorLabel(e.contributing_factor)}` : ""}]: ${e.body}`
    )
    .join("\n") || "(none yet)"
}
`;

  const ai = new GoogleGenAI({ apiKey });
  const interaction = await ai.interactions.create({ model: "gemini-3.5-flash-lite", input: prompt });

  return NextResponse.json({ draft: interaction.output_text ?? "" });
}
