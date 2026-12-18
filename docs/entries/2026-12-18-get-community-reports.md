---
title: "Giving the chat assistant eyes on the bulletin board"
date: 2026-12-18
summary: "A get_community_reports tool, so the chatbot itself can do the official-vs-community reconciliation this project was pitched around -- not just the one-off letter drafter."
---

## The gap

Stepping back to review the whole project surfaced something embarrassing:
the actual differentiator pitch for this project -- "7 of our neighbors
reported near-misses here, and there's already 6 recorded incidents" --
wasn't something the chat assistant could do. It had exactly 3 tools
(`get_crashes`, `top_intersections`, `is_on_high_injury_network`), all of
them DataSF-only. The official-vs-community reconciliation only existed
in one place: the bulletin board's own per-intersection letter drafter.
Ask the chatbot "have neighbors reported anything here," and it had
nothing to say.

## What got added

`get_community_reports(neighborhood?, intersection?)` -- queries the
site's own `intersections`/`reports`/`experiences` tables directly and
returns report/experience/near-miss counts plus a few sample report
titles, already aggregated. Wired into `site/lib/geminiChat.ts` alongside
the existing three tools, with one new system-prompt rule: when an answer
mentions both official and community numbers, label them separately and
never add them together.

Tested end to end against the live chat endpoint, not just the function in
isolation. Asked "have neighbors reported problems at 16th and Mission" --
it called the tool and answered correctly, closing with "(Note: this is
community-reported bulletin board activity, which is separate from
official DataSF crash data.)" unprompted. Then asked a harder one in the
same breath -- official crash count *and* bulletin board activity for the
same intersection, "give me one combined answer" -- and it called both
tools and still kept the two numbers apart: "Official DataSF records show
14... Separately... neighbors have posted 2 reports and 3 experiences."
That's the exact failure mode worth checking for, since "give me one
combined answer" is a natural nudge toward blending two numbers that
shouldn't be added.

## Why this one has no Python equivalent

Every other tool exists in both `tools/crash_tools.py` (Python,
research/eval side) and `site/lib/crashTools.ts` (the live app) --
documented duplication, since Vercel's functions run on Node. This tool
breaks that pattern on purpose: it reads the site's own Postgres database
directly, and the Python side has never had DB connectivity at all -- it
only ever talked to DataSF's public API. Giving Python a Postgres client
just for eval parity on one tool felt like solving a problem that doesn't
exist yet; noted instead as an open question for when evals actually need
to cover it.
