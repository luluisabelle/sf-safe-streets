---
title: "Closing a gap I'd just opened"
date: 2026-12-17
summary: "Found a dataset for whether the city has already fixed a dangerous intersection — which matters because recommending a fix that's already built would wreck the tool's credibility."
---

## The gap

Earlier today, writing the user-questions list, I flagged "has the city
already made a safety change here?" as a known gap — none of the five
original DataSF datasets cover it, and adding a new data source felt like
scope creep on day one.

Then I went looking anyway, mostly on a hunch that SFMTA must track this
somewhere public, and found
[SFMTA Projects - Polygons](https://data.sf.gov/Transportation/SFMTA-Projects-Polygons/6ibt-jpn7) —
spatial boundaries for SFMTA capital projects and Quick-Builds, with a
phase field (Planning / Implementation / Completed).

## Why this one's worth the scope creep

Because it's not just a nice-to-have — it directly protects the
countermeasure-suggestion feature from today's earlier addendum. If the
tool suggests "add a leading pedestrian interval here" at an intersection
where SFMTA already built one last year, that's not a minor miss, it's the
kind of error that makes a volunteer coordinator (and the supervisor's
office they're emailing) stop trusting every other number in the message.
Checking "what's already been done" before suggesting "what's plausible to
do" isn't optional once you take the countermeasure feature seriously.

## Caveats this dataset brings with it

Same rule as everything else in this project — surface the limits, don't
bury them:

- Only includes projects with a page on SFMTA.com or a Capital Improvement
  Plan entry. A small fix with no dedicated project page won't show up —
  false negative risk, not false positive.
- Project boundaries carry a 250ft buffer (added to capture affected
  supervisor districts/neighborhoods), so "a project is near this
  intersection" doesn't mean the project touched this specific corner.
- Updated manually by project managers "as needed," not on a fixed
  schedule — it can lag reality.

Updated `docs/user-questions.md` and the README to reflect this: the
question moved out of "known gap" into its own category, "What's already
been done," positioned right before the countermeasure question it
protects.

## Next up

Back to step 3 — exploring the data by hand in a notebook. Now with six
datasets instead of five.
