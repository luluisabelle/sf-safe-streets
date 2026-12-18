---
title: "A new severity_breakdown tool, two eval bugs, and a prompt gap -- all found by actually trying to close a known gap"
date: 2026-12-18
summary: "Fixing the minor-injury-fraction eval properly required a real tool, which then exposed a case-sensitivity bug in an unrelated check and a genuine missing system-prompt rule."
---

## The gap

The step-back review flagged that `minor-injury-fraction` had failed in
every saved eval run. Looking at why: the check only ever substring-matched
the expected count against the final answer text. No tool existed that
could actually produce that count -- `get_crashes` caps individual records
at 50, so once a scope's real total crash count exceeds that (it's 344 for
Mission pedestrian crashes over 5 years), the model literally cannot count
a severity breakdown from what it was handed. It was being asked a
question none of its tools could honestly answer.

## The fix: a real tool, not a prompt trick

Added `severity_breakdown(neighborhood, start_date, end_date, mode)` --
tallies every matching crash by injury severity level, in both
`tools/crash_tools.py` and `site/lib/crashTools.ts`, wired into both
Gemini tool loops with a new system-prompt rule telling the model to call
it instead of counting from `get_crashes`. Tightened the eval check itself
to match: it now verifies `severity_breakdown` was actually called with
the right number, not just that the right digits appear somewhere in the
prose.

## Two more things found while actually running it

**A case-sensitivity bug in an unrelated eval check.** Tightening
`minor-injury-fraction` meant rerunning the full suite, which surfaced a
new failure: `comparison` (an existing, unrelated case) failed because the
check did an exact-case substring match (`"16TH ST & MISSION ST" in
final_text`) against a model answer that had, inside a numbered
comparison, naturally restyled it to `"16th St & Mission St"`. The model
answered correctly; the check was wrong. Fixed by making location-name
matching case-insensitive everywhere it's used -- the fact being verified
is "did it name the right place," not "did it preserve our internal
database's all-caps formatting."

**A real missing system-prompt rule.** Also while expanding this run,
`gap-countermeasures` -- an existing case checking that the model doesn't
invent engineering recommendations -- failed for the first time. Reading
the actual transcript: the system prompt had zero instructions about
countermeasure questions, so the model just answered like a generic
helpful assistant and confidently listed four specific treatments under a
"### Plausible Engineering Fixes" heading, no hedge at all. This directly
contradicts what `/countermeasures` itself already says on the live site.
Added an explicit system-prompt rule (both Python and TS) naming exactly
which questions have no backing tool -- engineering treatments, prior
safety projects, victim demographics, hit-and-run rates -- and requiring
the model to say so rather than invent a plausible-sounding answer. Full
suite: 19/19 passing after.

## Also added

Two eval cases for the bicycle/vehicle-mode expansion
(`top1-location-bicycle`, `top1-location-vehicle`), which had zero
coverage despite being front-page content since that scope expansion
shipped.
