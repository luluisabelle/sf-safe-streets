---
title: "Expanding scope surfaced a bug that had nothing to do with expanding scope"
date: 2026-12-17
summary: "Adding bicycle/vehicle modes led to checking a field more carefully, which found a ~30% undercount in the one mode that already existed -- plus three new pages and a satellite hover."
---

## What was asked for, in order

A burst of related requests, tackled as one coherent batch rather than five
disconnected patches: expand past pedestrian-only to bicycle and
vehicle-vs-vehicle crashes, then expand past the Mission to all of SF, add
a hover-to-preview satellite view on intersection names in the chat, and
add pages for the datasets used and the standard engineering treatments
for common crash patterns.

## The bug that was hiding in "add bicycle mode"

Before writing the bicycle filter, checked what field actually identifies
it, since `type_of_collision` turned out to have no `'Vehicle/Bicycle'`
value at all — bicycle involvement only shows up via `mviw='Bicycle'`
("motor vehicle involved with"). That check led to a harder question: does
the *existing* pedestrian filter, `type_of_collision='Vehicle/Pedestrian'`,
actually capture every pedestrian crash?

It doesn't. `type_of_collision` records the collision's primary
mechanic — a vehicle can rear-end another vehicle (`type_of_collision`:
`"Rear End"`) and *also* strike a pedestrian as a secondary party in the
same incident. That pedestrian involvement shows up in `mviw='Pedestrian'`,
not in `type_of_collision`. Checked it directly against the Mission since
2021: `type_of_collision='Vehicle/Pedestrian'` caught 287 crashes;
`mviw='Pedestrian'` caught 394. **122 real pedestrian-involved crashes —
about 30% — were missing from every number this project had shown so far:**
the exploration notebook, the live chat demo, and the eval baseline.

Fixed the predicate everywhere it existed independently —
`tools/crash_tools.py`, `site/lib/crashTools.ts`, *and*
`evals/ground_truth.py` (which has its own independent query specifically
so a shared bug wouldn't look like a pass — and it had the identical bug,
found the same day). The corrected predicate:
`(type_of_collision='Vehicle/Pedestrian' OR mviw='Pedestrian')`. Mission
pedestrian crashes since 2021 went from 240 to 344.

## Modes and scope, done together

- **Modes:** `pedestrian` (fixed, see above), `bicycle` (`mviw='Bicycle'`),
  `vehicle` (`mviw NOT IN ('Pedestrian', 'Bicycle')` — vehicle-vs-vehicle
  only, by explicit choice, excluding anyone on foot or a bike).
- **Neighborhoods:** all 41 real `analysis_neighborhood` values, pulled
  from the live dataset rather than guessed, and validated in both
  `crash_tools.py` and `crashTools.ts` — an invalid name now fails loudly
  as a tool error instead of silently returning zero rows. The system
  prompt lists the real names so the model maps "Bayview" → "Bayview
  Hunters Point" correctly instead of guessing a spelling.

Both tested end to end before and after: "most dangerous intersection for
cyclists in the Castro" correctly resolves `neighborhood="Castro/Upper
Market"`, `mode="bicycle"`.

## Satellite preview

Hovering an intersection name in a chat reply now shows a small satellite
crop, pulled from Esri's World Imagery `export` endpoint — public, no API
key, takes a plain lat/lon bounding box so there's no slippy-map tile math
to get wrong. `top_intersections` now returns a lat/lon centroid (averaged
from the crash coordinates at that location) in both the Python and
TypeScript tool implementations, which the chat page uses to build a
location-name → coordinates map from the visible tool log and wrap
matching substrings in the reply text.

## Three new pages

- **`/data`** — every dataset used, what it's for, and the caveats from
  the README in one browsable place, plus links to San Francisco's
  [Street Safety Initiative](https://www.sf.gov/street-safety-initiative)
  (the city's current official framework, adopted December 2025) for
  policy context.
- **`/tools`** — renders `TOOL_DECLARATIONS` straight from
  `lib/geminiChat.ts`, so the page can't drift from what the model
  actually sees.
- **`/countermeasures`** — standard pedestrian-safety treatments from
  FHWA's Proven Safety Countermeasures program, NACTO's Urban Street
  Design Guide, and SFMTA's own Vision Zero Quick-Build Toolkit, loosely
  matched to the contributing-factor categories that actually show up in
  the crash data. Explicitly framed as reference material, not a tool
  recommendation — matching the design principle from earlier today that
  Claude shouldn't assert a specific fix as verified without a tool behind
  it. Backed up with real numbers from SFMTA's 2026 year-in-review: 925
  intersection upgrades on the High Injury Network, 700 crosswalks
  upgraded, an 87% average reduction in excessive speeding on
  camera-enforced streets — these treatments aren't hypothetical, they're
  what the city is already building.

## Next up

Re-ran the eval set after the pedestrian-filter fix and the scope change;
one case (`out-of-scope-neighborhood`) was testing behavior that's now
intentionally different, so it was rewritten into two cases: a real
neighborhood should resolve and answer, a made-up one should still be
refused. Full results in `evals/results/`. Back to step 6 — iterating on
the still-open `minor-injury-fraction` gap — whenever that's next.
