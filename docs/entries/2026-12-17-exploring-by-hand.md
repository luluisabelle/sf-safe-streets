---
title: "What the data actually looks like, with no model in the loop yet"
date: 2026-12-17
summary: "Answered the 16 user questions by hand in a pandas notebook. Found more real problems than expected — none of them fatal, all of them worth knowing before writing a single Claude tool."
---

## Scope

Pedestrian crashes in the Mission, 2021–2025 (five complete calendar
years — 2026 is still partial, and including it would make the most
recent year look artificially low). 240 crashes in scope. The full
notebook is
[`notebooks/01_explore_mission_pedestrian_crashes.ipynb`](https://github.com/luluisabelle/sf-safe-streets/blob/main/notebooks/01_explore_mission_pedestrian_crashes.ipynb) —
every cell actually executed, not hand-typed output.

## What broke, and what it means for the build

**Intersection names aren't a single column.** `primary_rd`/`secondary_rd`
can appear in either order for the same physical corner — a naive group-by
silently splits one intersection into two. Sorting the pair before
grouping fixes it, but it's the kind of bug that produces *plausible,
wrong* numbers rather than an obvious crash. That's worse.

**The HIN "is this corner on it" question has no clean answer yet.**
Started trying to match by street name, hit something that looked like a
bug (a "Mission St" HIN segment at "Whipple Ave," which sounded like a
different city) — turned out to be real; Mission St runs through six SF
neighborhoods, so street name + neighborhood isn't a safe filter. Switched
to the ID join both datasets actually share (`cnn_sgmt_fkey` ↔
`cnn_sgmt_pkey`). That's the right idea, but the key is simply **missing
on about half of crash records**, so the ID join alone only resolves
roughly a third of crashes with confidence. `is_on_high_injury_network`
is going to need a geographic fallback (matching coordinates against the
HIN line geometry directly), not just a lookup — that's now a real task
for step 4, not a nice-to-have.

**The Socrata API drops all-null columns instead of returning them
empty.** Hit this directly: pulling `parties` data for one intersection,
`oaf_viol_cat` (which carries the hit-and-run flag) wasn't just NaN — the
column didn't exist in the response at all, because every row happened to
be null for it. `tools/datasf.py`'s `fetch()` now takes an
`ensure_columns` argument to guard against this. Left the live example in
the notebook rather than quietly fixing it and moving on, because it's
exactly the kind of bug that would silently produce `KeyError`s or empty
results deep inside a tool call later.

**Hit-and-run will always be an undercount, not a rate.** Following from
the above: the field exists and has real values elsewhere (20 hits out of
~2,900 party records Mission-wide), just not for every corner. The tool
has to phrase this as "N confirmed hit-and-runs" with an explicit note
that the true number may be higher — never as a clean percentage.

**"What's already been done" needs geometry too, not just a neighborhood
filter.** Filtering SFMTA Projects by `neighborhood LIKE '%Mission%'`
returns district-wide plans and duplicate rows (same project listed once
per supervisor district it touches) — nothing in the result is obviously
*at* the intersection in question. Same fix needed as the HIN problem:
point-in-polygon against the project's actual shape, not a name filter.

## What didn't break

Pleasant surprise: `vz_pcf_description` (the primary collision factor,
already in plain English — e.g. "Driver or bicyclist to yield
right-of-way at crosswalks") is clean and specific enough to drive the
"why is this dangerous" feature directly. Coordinates were complete for
this slice (0 missing out of 240) — though that's likely a function of a
relatively recent, relatively well-trafficked neighborhood, not a
citywide guarantee.

## Next up

Step 4: the dumbest working version — a terminal loop with the Claude API
and 2-3 tools. The HIN and SFMTA-projects geometry problems are real, but
solving them properly (geopandas, buffer distances) is its own piece of
work. Plan is to ship the ID-join version first, label its limits
honestly in the tool's own output, and come back to the geographic
fallback once there's an end-to-end loop to test it against.
