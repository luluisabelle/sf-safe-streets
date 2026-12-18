---
title: "Splitting \"what happened\" from \"why\" -- a near-miss shouldn't have to pick a cause instead"
date: 2026-12-18
summary: "incident_type was one flat dropdown mixing outcome and cause, which forced reporters to choose between them. Split into two independent fields."
---

## The question that exposed it

Asked directly: does the near-miss emphasis throughout the board actually
make sense? It does, conceptually -- a near-miss is the one category of
community evidence official DataSF data can never contain. A collision
eventually shows up in city records; a near-miss never does. That's the
real differentiator, which is why it gets counted and highlighted
everywhere (board cards, the data view, the letter drafter).

But the *implementation* didn't match that reasoning. `incident_type` was
a single dropdown with seven mutually exclusive values: `near_miss`,
`collision`, `speeding`, `blocked_crosswalk`, `failure_to_yield`,
`red_light_running`, `other`. That forces a false choice -- a near-miss
*caused by* speeding has to be filed as either "near-miss" or "speeding,"
losing whichever one didn't get picked. Those are two different
questions: **what happened** (did anyone get hit) and **why** (an
optional guess at the cause). Flattening them into one list was the
actual bug the "doesn't quite make sense" feeling was pointing at.

## The fix

Split into two columns on both `reports` and `experiences`:

- `outcome` -- required, `collision` or `near_miss`.
- `contributing_factor` -- optional, one of the original five causes
  (speeding, blocked crosswalk, failure to yield, red-light running,
  other), now completely independent of outcome.

Both the report form and the quick-experience form now show two selects
instead of one. The data view's filters and sortable columns split the
same way (Outcome, Factor). The letter drafter and `get_community_reports`
(the chat tool) both now count near-misses from `outcome = 'near_miss'`
directly instead of a derived boolean that used to come from the same
flattened `incident_type` value.

Tested the exact combination the old model couldn't represent: a
near-miss caused by speeding, submitted and saved with both fields intact
-- then confirmed the chat tool still correctly separates community counts
from official DataSF numbers after the schema change underneath it.
