---
title: "Making the intersection the primary entity, and a dedup bug caught in review"
date: 2026-12-18
summary: "Restructured the bulletin board so one intersection holds many reports and experiences, instead of each report standing alone — and nearly shipped a bug that would have merged two different real streets."
---

## Why restructure

The bulletin board originally treated each report as its own standalone
row — location, neighborhood, and coordinates all lived on the report
itself. That's fine for one report per intersection, but it's exactly the
Facebook-thread problem this feature exists to fix: a second neighbor
reporting the same corner just created a second, disconnected post instead
of adding to the first.

The fix: a new `intersections` table is now the primary entity.
`reports.intersection_id` and `experiences.intersection_id` both point to
it. `/board` lists intersections, not reports; `/board/[id]` is one
intersection's page, showing every report and every added experience
under it, and the letter drafter now aggregates *all* reports and
experiences at that intersection into one reconciliation against official
DataSF stats — not just one report's worth.

New reports can either create a fresh intersection (typed or picked from
autocomplete) or post directly under an existing one via "Add a report
here" on that intersection's page, which locks the location field so a
second report can't accidentally drift to a slightly different location
string.

## The dedup bug

Deduping intersections means normalizing location text into a comparison
key, so "Frederick St & Stanyan St" and "Stanyan St & Frederick St" collapse
to the same row regardless of street order. My first pass also stripped
street-type suffixes (St, Ave, Blvd, ...) before comparing, on the theory
that "Frederick" and "Frederick St" are obviously the same place.

Caught before it shipped: **"17th Ave" and "17th Street" are not the same
place in San Francisco.** The Richmond and Sunset have numbered Avenues;
the Mission, Castro, and other neighborhoods have numbered Streets with the
same numbers. Stripping the suffix would have silently merged two real,
distinct intersections into one board the first time someone reported on
either.

The fix was to *not* strip the suffix, accepting a smaller, safer gap
instead: a free-typed "frederick & stanyan" (no "St") won't dedupe against
the canonical autocomplete-sourced text. That's an acceptable asymmetry —
under-merging just means an occasional duplicate board; over-merging
corrupts which real street a report is actually about. Consistent with
this project's running principle that a visible gap beats a silently wrong
number.

## Also shipped

- Search on `/board` (by intersection text or neighborhood) now that there
  can be many boards to scroll through.
- A seed script (`site/scripts/seed.mjs`) with four real SF intersections
  and clearly fictional demo reports/experiences, so the board isn't empty
  when reviewing the UI.
