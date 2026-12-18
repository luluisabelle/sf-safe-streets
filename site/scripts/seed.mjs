// Seeds the bulletin board with demo data so the UI isn't empty during
// review/demo. Clearly fictional reports under real SF intersections --
// never confused with the official DataSF crash stats used elsewhere.
// Run with:
//   npx dotenv -f .env.local -- node scripts/seed.mjs
import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL);

const SEED = [
  {
    location_text: "16TH ST & MISSION ST",
    neighborhood: "Mission",
    lat: 37.7648,
    lon: -122.4194,
    reports: [
      {
        title: "Cars blow through the crosswalk on the north side",
        author_name: "Priya N.",
        story:
          "I cross here every morning on my way to BART and at least twice a week a car turns right on red without even slowing down to check for people already in the crosswalk. There's a lot of foot traffic because of the BART entrance and the bus stop, and it feels like it's only a matter of time before someone gets hit.",
        outcome: "near_miss",
        contributing_factor: "failure_to_yield",
        incident_date: "2026-11-02",
        time_of_day: "morning",
      },
      {
        title: "No visible countdown signal on the Mission St side",
        author_name: "Daniel R.",
        story:
          "The pedestrian signal on the south crosswalk doesn't give enough time for slower walkers, especially elderly folks heading to the senior center down the block. I've seen people still in the street when the light turns.",
        outcome: "near_miss",
        contributing_factor: null,
        incident_date: "2026-10-14",
        time_of_day: "midday",
      },
    ],
    experiences: [
      {
        author_name: "Grace T.",
        body: "Nearly got clipped by a car turning left from Mission onto 16th last month. Driver didn't even look.",
        outcome: "near_miss",
        contributing_factor: "failure_to_yield",
        incident_date: "2026-11-09",
        time_of_day: "evening",
      },
      {
        author_name: "Omar K.",
        body: "This corner is chaos during rush hour, between BART riders, the 14/49 bus stop, and double-parked cars.",
        outcome: "near_miss",
        contributing_factor: null,
        incident_date: null,
        time_of_day: "evening",
      },
      {
        author_name: "Linh V.",
        body: "My kid's stroller got boxed in by a car that pulled into the crosswalk to beat the light.",
        outcome: "near_miss",
        contributing_factor: "blocked_crosswalk",
        incident_date: "2026-12-01",
        time_of_day: "morning",
      },
    ],
  },
  {
    location_text: "MASONIC AVE & GEARY BLVD",
    neighborhood: "Western Addition",
    lat: 37.7828,
    lon: -122.4463,
    reports: [
      {
        title: "Masonic is basically a highway through a residential neighborhood",
        author_name: "Jordan M.",
        story:
          "Even with the road diet a few years back, cars still regularly go 40+ in a 25 zone here. I've watched close calls at this intersection almost every time I walk my dog in the evening. The crossing distance is long and there's no median refuge on the north crosswalk.",
        outcome: "near_miss",
        contributing_factor: "speeding",
        incident_date: "2026-11-20",
        time_of_day: "evening",
      },
    ],
    experiences: [
      {
        author_name: "Esteban F.",
        body: "Saw a cyclist get forced onto the sidewalk by a car cutting the corner too tight turning onto Geary.",
        outcome: "near_miss",
        contributing_factor: "failure_to_yield",
        incident_date: "2026-10-30",
        time_of_day: "midday",
      },
      {
        author_name: "Ming-Hui C.",
        body: "Left turn arrow is too short -- cars rush through after it turns red.",
        outcome: "near_miss",
        contributing_factor: "red_light_running",
        incident_date: null,
        time_of_day: null,
      },
    ],
  },
  {
    location_text: "VALENCIA ST & 24TH ST",
    neighborhood: "Mission",
    lat: 37.7527,
    lon: -122.4204,
    reports: [
      {
        title: "Delivery trucks blocking the bike lane force cyclists into traffic right at the crosswalk",
        author_name: "Ava S.",
        story:
          "This is a packed commercial corridor and double-parked delivery vehicles are a daily occurrence right at the intersection. Cyclists swerving around them end up in the pedestrian crossing path right as people are stepping off the curb.",
        outcome: "near_miss",
        contributing_factor: "blocked_crosswalk",
        incident_date: "2026-12-05",
        time_of_day: "midday",
      },
    ],
    experiences: [],
  },
  {
    location_text: "FREDERICK ST & STANYAN ST",
    neighborhood: "Haight Ashbury",
    lat: 37.766409,
    lon: -122.452941,
    reports: [
      {
        title: "Blind corner where Stanyan curves -- drivers don't see pedestrians until it's close",
        author_name: "Beatriz O.",
        story:
          "The curve in the road combined with parked cars right up to the corner makes it hard for drivers to see anyone waiting to cross Stanyan. I've started waving my arms to make sure oncoming cars actually see me before stepping out.",
        outcome: "near_miss",
        contributing_factor: "other",
        incident_date: "2026-09-30",
        time_of_day: "night",
      },
    ],
    experiences: [
      {
        author_name: "Henry W.",
        body: "Near-miss on my bike here -- a driver rolled through the stop sign without pausing.",
        outcome: "near_miss",
        contributing_factor: "failure_to_yield",
        incident_date: "2026-12-10",
        time_of_day: "night",
      },
    ],
  },
];

// Keep this in sync with locationKey() in lib/db.ts -- deliberately does
// NOT strip street-type suffixes (17th Ave != 17th St in SF).
function locationKey(locationText) {
  const parts = locationText
    .toUpperCase()
    .split(/\s*(?:&|\/|,| AND )\s*/)
    .map((p) => p.trim())
    .filter(Boolean)
    .sort();
  return parts.join(" & ");
}

async function main() {
  for (const entry of SEED) {
    const key = locationKey(entry.location_text);
    const [intersection] = await sql`
      INSERT INTO intersections (location_text, location_key, neighborhood, lat, lon)
      VALUES (${entry.location_text}, ${key}, ${entry.neighborhood}, ${entry.lat}, ${entry.lon})
      ON CONFLICT (location_key) DO UPDATE SET location_key = EXCLUDED.location_key
      RETURNING id
    `;

    for (const report of entry.reports) {
      await sql`
        INSERT INTO reports (intersection_id, title, story, author_name, outcome, contributing_factor, incident_date, time_of_day)
        VALUES (
          ${intersection.id}, ${report.title}, ${report.story}, ${report.author_name},
          ${report.outcome}, ${report.contributing_factor}, ${report.incident_date}, ${report.time_of_day}
        )
      `;
    }
    for (const exp of entry.experiences) {
      await sql`
        INSERT INTO experiences (intersection_id, author_name, body, outcome, contributing_factor, incident_date, time_of_day)
        VALUES (
          ${intersection.id}, ${exp.author_name}, ${exp.body},
          ${exp.outcome}, ${exp.contributing_factor}, ${exp.incident_date}, ${exp.time_of_day}
        )
      `;
    }
    console.log(`seeded ${entry.location_text} (intersection ${intersection.id})`);
  }
  console.log("seed complete");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
