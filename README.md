# SF Safe Streets Assistant

A tool for pedestrian-safety advocacy volunteers in San Francisco: find the most
dangerous streets and intersections in a neighborhood, check them against the
city's official High Injury Network, and draft a source-linked, data-backed
message to a district supervisor or SFMTA — in minutes instead of hours.

Built as a hands-on exercise in Claude API tool use, evals, and prompt
iteration — and as a case study in how to adopt this kind of tool with a real
nonprofit partner. The full build log, including what didn't work, is in
[`docs/BUILD_LOG.md`](docs/BUILD_LOG.md) and published at the project site.

## Why

I live in San Francisco and have witnessed multiple hit-and-runs and near
pedestrian collisions. Advocacy volunteers who want to push for safety
improvements have to manually pull crash data and write it up themselves —
this should take minutes, not hours, and every number should be traceable to
source data.

## Design principles

- **Claude reasons and writes; code does the math.** Tools return computed
  results — the model never counts or aggregates rows itself.
- Every number in a drafted message links back to its source data.
- **Human in the loop.** Claude drafts, a person reviews and sends. Nothing
  auto-sends.
- Data caveats are surfaced, not hidden (see below).
- Start narrow: one neighborhood, pedestrian crashes only. Expand later.

## Data sources

All data from [DataSF](https://data.sfgov.org) (Socrata API):

- [Traffic Crashes Resulting in Injury](https://data.sfgov.org/d/ubvf-ztfx)
- [Parties Involved](https://data.sfgov.org/d/8gtc-pjc6)
- [Victims Involved](https://data.sfgov.org/d/nwes-mmgh)
- [Traffic Crashes Resulting in Fatality](https://data.sfgov.org/d/dau3-4s8f)
- [High Injury Network (2024)](https://data.sfgov.org) / [2022 version](https://data.sfgov.org/d/8vtn-qytr)

**Known caveats this tool must always surface:**
- The High Injury Network reflects only severe/fatal injuries (2020–2024) —
  it can miss streets with many minor-injury crashes, and it is not a
  prediction of future risk.
- Near misses aren't in any official dataset.
- Some crash records lack valid coordinates.

## Repo layout

- `notebooks/` — exploratory pandas analysis of the raw data
- `tools/` — the Claude tool-use functions (`get_crashes`, `top_intersections`,
  `is_on_high_injury_network`, …)
- `evals/` — ground-truth eval cases and grading scripts
- `docs/` — the running build log (published to the site below)
- `site/` — Next.js site documenting the project, deployed on Vercel

## Status

Early scaffolding. See `docs/BUILD_LOG.md` for the dated build log.
