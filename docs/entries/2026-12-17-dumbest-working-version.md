---
title: "The dumbest working version, running on a free model"
date: 2026-12-17
summary: "A real terminal loop with 3 tools, calling Gemini for now. One model swap, one real hang to debug, and one genuine gap the loop surfaced on its own."
---

## Scope and a provider swap

Step 4 of the build plan: a terminal loop, the Claude API, 2-3 tools. One
change from the plan — it's calling **Google's Gemini API** for now, not
Claude, to test the harness for free while iterating. The design is built
so that's a cheap decision to walk back: `tools/crash_tools.py` (the actual
`get_crashes`, `top_intersections`, `is_on_high_injury_network` logic from
the exploration notebook) has no model-specific code in it at all. The only
file that knows it's talking to Gemini is `tools/llm_gemini.py` — tool
schemas, the function-call loop, the system prompt. Swapping to Claude
later means writing one new file in that shape, not touching the tools.

## A real hang, and how it got debugged

First attempt used `gemini-4-hydrogen` — a model name that looked almost too
playful to be real, pulled from Google's docs — and it just... hung.
No error, not even after 75 seconds. Before assuming the fetched docs were
wrong, checked the installed SDK directly: `client.models.list()` confirmed
`gemini-4-hydrogen` is a real, live model. So the hang was real too — it
turned out to be a frontier-tier reasoning model, not a lightweight one,
and slow enough that even "say hi in 3 words" didn't return inside a
60-second client timeout.

Switched to `gemini-3.5-flash-lite` (confirmed via the same live model
list) — same code, ~11 seconds for a trivial call, and the full tool-use
loop works end to end. Also added an explicit client-side timeout
(`http_options`), since the default is apparently "wait forever," which is
not a failure mode you want discovering itself in a demo.

## What a real run looks like

> **Q:** What are the top 3 most dangerous intersections for pedestrians in
> the Mission over the last 5 years?

The model picked a 5-year date range on its own (2021–2025, correctly
excluding the partial current year — the system prompt just says "complete
calendar years," it worked out the math), called `top_intersections`, then
*on its own initiative* called `is_on_high_injury_network` for all three
results without being asked — and reported the "unknown vs. not-on-network"
distinction correctly for each one, unprompted, straight from the system
prompt's rule about it.

## A gap the loop found, not a gap we guessed

Multi-turn memory works too (second question referenced "it" from the
first, correctly, via `previous_interaction_id`). But asking a natural
follow-up — "what was its primary collision factor" — surfaced a real
missing piece: there's no tool that aggregates contributing factors across
crashes at a location. The model had only `get_crashes`, which returns a
flat list, and it correctly **refused to eyeball a summary out of that
list itself**, citing the "don't recompute things yourself" rule in its
own system prompt:

> "Because my rules prohibit recomputing, re-summing, or re-ranking
> numbers or categories directly without a specific tool call summarizing
> the primary collision factors, I cannot state a single overall primary
> collision factor for the intersection."

That's the design principle working exactly as intended — and it's a much
better way to discover a missing tool than guessing one in advance. This
is `crash_factors`, already named as a planned tool in the README; now
there's a concrete, real conversation that failed without it, which is
better eval material than a made-up test case would have been.

## Next up

Step 5: a real eval set with ground truth computed directly from the CSVs
— including a case built from this exact gap, so fixing it is measurable
rather than just "feels better now."
