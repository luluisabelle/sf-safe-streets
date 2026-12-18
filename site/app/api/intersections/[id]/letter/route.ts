import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { intersectionCrashRecord } from "@/lib/crashTools";

// The Neon driver returns DATE columns as native Date objects, not plain
// "YYYY-MM-DD" strings -- interpolating one directly into the prompt would
// print a verbose Date#toString() instead of a clean date.
function isoDate(value: string | Date | null): string | null {
  if (value == null) return null;
  return value instanceof Date ? value.toISOString().slice(0, 10) : value;
}

// "near_miss" + "failure_to_yield" -> "near miss, failure to yield"
function categoryText(row: { outcome: string | null; contributing_factor: string | null }): string {
  const parts = [row.outcome, row.contributing_factor].filter((v): v is string => Boolean(v));
  return parts.map((v) => v.replaceAll("_", " ")).join(", ") || "not specified";
}

const SITE_URL = "https://sf-safe-streets.vercel.app";

// Appended by code, not written by the model, so the links and the wording
// are the same every time. Plain text, because the letter gets pasted into
// an email.
function sourcesNote(intersectionId: number, hasOfficialData: boolean): string {
  const official = hasOfficialData
    ? "Crash figures are from San Francisco's public DataSF records (https://data.sfgov.org/d/ubvf-ztfx). "
    : "";
  return (
    `Sources: ${official}Neighbor reports are self-reported and unverified, collected at ` +
    `${SITE_URL}/board/${intersectionId}. This letter was drafted with SaFer Streets, a ` +
    "volunteer-built tool, and reviewed by the sender."
  );
}

// Reconciles two sources explicitly, never blending them into one number:
// official DataSF crash stats for this exact intersection (code does the
// math, not the model) and self-reported community evidence from the bulletin
// board -- every report and experience posted under this intersection,
// counted here, not estimated by the model.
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
  `) as unknown as { title: string; story: string; author_name: string; outcome: string | null; contributing_factor: string | null; incident_date: string | null }[];
  const experiences = (await db`
    SELECT author_name, body, outcome, contributing_factor, incident_date, created_at
    FROM experiences WHERE intersection_id = ${id} ORDER BY created_at ASC
  `) as unknown as { author_name: string; body: string; outcome: string | null; contributing_factor: string | null; incident_date: string | null }[];
  const reportNearMisses = reports.filter((r) => r.outcome === "near_miss").length;
  const experienceNearMisses = experiences.filter((e) => e.outcome === "near_miss").length;

  // The last five full calendar years
  const lastYear = new Date().getUTCFullYear() - 1;
  const firstYear = lastYear - 4;
  let record: Awaited<ReturnType<typeof intersectionCrashRecord>>;
  try {
    record = await intersectionCrashRecord({
      location: intersection.location_text,
      start_date: `${firstYear}-01-01`,
      end_date: `${lastYear}-12-31`,
    });
  } catch {
    // Better no letter than one that quietly leaves out the official record
    return NextResponse.json(
      { error: "The city's crash data isn't responding right now, so the letter wasn't drafted. Please try again in a minute." },
      { status: 503 }
    );
  }

  let officialContext: string;
  if (!record) {
    officialContext =
      "DataSF has no crash records under this intersection name, which may only mean the name is spelled differently there. Do not state any official crash figure or claim there were none.";
  } else if (record.crash_count === 0) {
    officialContext = `DataSF records for ${firstYear} through ${lastYear} show 0 injury crashes involving pedestrians at or near this intersection. Near-misses and minor incidents are not captured by official data, so this does not show the intersection is safe. Say so honestly.`;
  } else {
    officialContext = [
      `- Injury crashes involving pedestrians at or near this intersection, ${firstYear} through ${lastYear}: ${record.crash_count}`,
      ...Object.entries(record.by_severity).map(([label, n]) => `  - severity "${label}": ${n}`),
      ...[
        { label: "on a street segment in the city's 2022 High Injury Network", n: record.on_2022_hin },
        { label: "on a segment outside the city's 2022 High Injury Network", n: record.not_on_2022_hin },
        { label: "could not be matched to the city's 2022 High Injury Network either way", n: record.hin_unknown },
      ]
        .filter(({ n }) => n > 0)
        .map(({ label, n }) => `- Of those ${record.crash_count}, ${label}: ${n}`),
    ].join("\n");
  }

  const prompt = `Draft a respectful, factual letter from a neighborhood resident to a San Francisco
district supervisor or SFMTA, asking them to look into safety at this intersection.

Rules:
- Clearly separate TWO kinds of evidence and never blend their numbers together: official
  DataSF crash records, and self-reported community evidence from a neighborhood bulletin board
  (both full reports and shorter added experiences). Say explicitly that the community evidence
  is self-reported, not verified official data.
- Do not invent or round any number. Use only the exact figures given below.
- Write the figures into natural sentences, with normal singulars and plurals and dates like
  "November 2, 2026". Crashes that could not be matched to
  the High Injury Network are unknown; never describe them as outside it.
- Refer to neighbors by name or as "they"; never guess anyone's gender.
- Plain text only, no markdown, bold, or headings: it will be pasted into an email. Do not
  repeat the bracketed category labels; describe them in words.
- Tone: factual and specific, not alarmist. This goes to an elected official's office.
- End with a clear, concrete ask (e.g. a traffic safety review of the intersection), then a
  sign-off with the placeholder [Your name].
- Do not add a sources list, links, or a note about how the letter was written. That is added
  separately below the signature.

OFFICIAL DATA:
${officialContext}

INTERSECTION: ${intersection.location_text}

COMMUNITY REPORTS (${reports.length} total, ${reportNearMisses} of them near-misses):
${
  reports
    .map(
      (r) =>
        `- "${r.title}" by ${r.author_name}${isoDate(r.incident_date) ? ` (${isoDate(r.incident_date)})` : ""} [${categoryText(r)}]: ${r.story}`
    )
    .join("\n") || "(none yet)"
}

ADDITIONAL NEIGHBOR EXPERIENCES (${experiences.length} total, ${experienceNearMisses} of them near-misses):
${
  experiences
    .map(
      (e) =>
        `- ${e.author_name}${isoDate(e.incident_date) ? ` (${isoDate(e.incident_date)})` : ""} [${categoryText(e)}]: ${e.body}`
    )
    .join("\n") || "(none yet)"
}
`;

  const ai = new GoogleGenAI({ apiKey });
  const interaction = await ai.interactions.create({ model: "gemini-3.5-flash-lite", input: prompt });

  const letter = interaction.output_text?.trim();
  if (!letter) return NextResponse.json({ error: "The draft came back empty. Please try again." }, { status: 502 });

  return NextResponse.json({ draft: `${letter}\n\n${sourcesNote(intersection.id, record !== null)}` });
}
