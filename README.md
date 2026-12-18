# SaFer Streets

A tool for pedestrian-safety advocacy volunteers in San Francisco: find the most
dangerous streets and intersections in any SF neighborhood, check them against
the city's official High Injury Network, and draft a source-linked, data-backed
message to a district supervisor or SFMTA — in minutes instead of hours. Covers
pedestrian, bicycle, and vehicle-vs-vehicle crashes.

Built as a hands-on exercise in Claude API tool use, evals, and prompt
iteration — and as a case study in how to adopt this kind of tool with a real
nonprofit partner. The full build log, including what didn't work, is in
[`docs/entries/`](docs/entries) and published at the project site's
[`/journal`](https://sf-safe-streets.vercel.app/journal).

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
- Started narrow (one neighborhood, pedestrian crashes only) and expanded
  deliberately once the narrow version worked: all 41 SF neighborhoods
  (validated against the dataset's real controlled vocabulary, not
  free text), plus bicycle and vehicle-vs-vehicle modes.
- **A known next step, written down rather than hidden: "why" and "what to
  do" aren't computed per location yet.** Today the chat tool answers
  "where and how much" — crash counts, rankings, High Injury Network
  status. A static reference page ([`/countermeasures`](https://sf-safe-streets.vercel.app/countermeasures))
  maps common crash-data contributing factors (left-turn conflicts,
  speeding, poor visibility, …) to standard FHWA/NACTO/SFMTA treatments,
  sourced and never invented — but it's general vocabulary for a
  conversation with SFMTA, not yet a tool that matches one specific
  intersection's actual contributing-factor data to a specific treatment.
  The page says this explicitly rather than implying otherwise.

## Data sources

All data from [DataSF](https://data.sfgov.org) (Socrata API):

- [Traffic Crashes Resulting in Injury](https://data.sfgov.org/d/ubvf-ztfx)
- [Parties Involved](https://data.sfgov.org/d/8gtc-pjc6)
- [Victims Involved](https://data.sfgov.org/d/nwes-mmgh)
- [Traffic Crashes Resulting in Fatality](https://data.sfgov.org/d/dau3-4s8f)
- [High Injury Network (2024)](https://data.sfgov.org) / [2022 version](https://data.sfgov.org/d/8vtn-qytr)
- [SFMTA Projects - Polygons](https://data.sf.gov/Transportation/SFMTA-Projects-Polygons/6ibt-jpn7) —
  capital and Quick-Build project boundaries, used to check whether a
  safety fix has already been built or planned at a location

**Known caveats this tool must always surface:**
- The High Injury Network reflects only severe/fatal injuries (2020–2024) —
  it can miss streets with many minor-injury crashes, and it is not a
  prediction of future risk.
- Near misses aren't in any official dataset.
- Some crash records lack valid coordinates.
- "Pedestrian-involved" is not simply `type_of_collision='Vehicle/Pedestrian'`
  — that field is the collision's primary mechanic, so a pedestrian hit
  during a vehicle-on-vehicle crash is missed by it. The real signal is
  `mviw='Pedestrian'`, which is a bigger, more complete set (confirmed:
  it caught ~30% more real pedestrian crashes in the Mission than the
  field we started with). Found this the hard way — see the build journal.
- SFMTA Projects - Polygons is fetchable (registered in `tools/datasf.py`)
  but **not yet wired into a tool** a volunteer or the chat assistant can
  actually query — so "has the city already fixed this?" is currently an
  open question the project doesn't answer. If/when it is: project
  boundaries carry a 250ft buffer (to capture affected supervisor
  districts/neighborhoods), so "near" a location won't mean "at" it, and
  the data is updated manually by project managers, not on a fixed
  schedule.

## Repo layout

- `notebooks/` — exploratory pandas analysis of the raw data
- `tools/` — the tool-use functions the chat model can call
  (`get_crashes`, `top_intersections`, `is_on_high_injury_network`,
  `severity_breakdown`) and the LLM-provider glue (`llm_gemini.py` for
  now — see below)
- `cli.py` — the terminal loop (step 4 of the build plan)
- `evals/` — the eval set (`cases.py`), ground truth computed independently
  of the tools (`ground_truth.py`), the runner (`run_evals.py`), and dated
  result snapshots (`results/`) — run with `uv run python -m evals.run_evals`
- `docs/` — the running build log (published to the site below), plus
  [`user-questions.md`](docs/user-questions.md) (the 16 real questions this
  was scoped against) and [`demo-story.md`](docs/demo-story.md) (a
  suggested walkthrough script for demoing the live site)
- `site/` — Next.js site documenting the project, deployed on Vercel.
  Includes a chat UI (`/chat`), data/tools/countermeasures reference pages,
  a neighborhood bulletin board (`/board`) backed by Neon Postgres + Vercel
  Blob, and a feedback page (`/feedback`, emailed via Resend). The board is
  scoped by intersection (not by individual post) — neighbors post a
  report or a quicker "experience" under a specific intersection, either
  can be posted anonymously, and a volunteer can draft a letter that
  reconciles official DataSF stats with everything self-reported at that
  intersection without ever blending the two kinds of evidence. The chat
  assistant can query this board data too, via a `get_community_reports`
  tool — TypeScript-only, since it reads the site's own Postgres database
  directly, which the Python side deliberately never touches.

**Note on the model:** the tool-use loop currently calls Google's Gemini API
(free tier) rather than Claude. The design principles above — code does the
math, caveats stay visible, nothing auto-sends — are provider-agnostic by
construction: `tools/crash_tools.py` has no model-specific code at all, and
the one file that would need to change to swap to the Claude API is
`tools/llm_gemini.py`.

## Status

Live at [sf-safe-streets.vercel.app](https://sf-safe-streets.vercel.app): the chat tool (5
tools, including one that reads the bulletin board), the intersection-scoped bulletin board,
and a feedback page are all shipped. Still open: the "why is this dangerous / what could help
at this specific spot" layer is reference material, not a computed-per-location answer. See
[`docs/entries/`](docs/entries) for the dated build log, including what didn't work.
