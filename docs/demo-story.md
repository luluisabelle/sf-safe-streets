# Demo script (~5-7 min)

A suggested order to click through [sf-safe-streets.vercel.app](https://sf-safe-streets.vercel.app)
live, with what to say at each stop. Written for an interview demo, not for a user --
it's annotated with *why this matters*, not just *what to click*.

## 1. Homepage -- the pitch in one paragraph

Read the opening paragraph aloud, or paraphrase it: a volunteer who wants to make the
case for a safer intersection has to manually pull data from several city datasets,
cross-check it, and write it up by hand -- hours of work with no guarantee the numbers
are even right. This gets that to minutes, with every number traceable to source data.

**Point at the design principles list.** This is the thesis of the whole project: the
model reasons and writes, code does every count/sum/rank. That one sentence is the
answer to almost every "how do you prevent hallucination" question that follows.

## 2. `/chat` -- ask it something real

Ask: *"What are the most dangerous intersections for pedestrians in the Mission over
the last 5 years?"*

While it streams, narrate what's happening: the model calls `top_intersections`
(visible as a tool-call chip before the text), the actual ranking and severity
scoring happens in Python/TypeScript code, and the model only narrates a result it
was handed. Follow up with: *"Is the top one on the High Injury Network?"* --
demonstrates multi-turn tool use and the "unknown ≠ not on the network" caveat
(~half of crashes have no segment ID to match against).

**If there's time:** ask about a different mode -- *"What about for cyclists?"* --
to show the bicycle/vehicle-mode expansion wasn't just a copy-paste of the pedestrian
path (different DataSF field, `mviw='Bicycle'`, no `type_of_collision` equivalent at
all -- see the journal entry on this if asked why that was tricky).

## 3. `/board` -- the differentiator

This is the part a pure "LLM + public dataset" demo doesn't have: a neighborhood
bulletin board, scoped by intersection, where residents post what official data
can't see -- near-misses, in particular.

Click into an intersection with both reports and experiences (16th & Mission in the
seed data has both). Point out:

- **Bulletin view**: full reports and short "experiences" merged into one feed, not
  split into two sections -- the whole point of scoping to an intersection is that
  everything about one place stays together.
- **Data view**: toggle to it, filter by near-miss or incident type. This is the
  "how many of these were X" view a volunteer organizing outreach actually wants,
  and the classification (type/date/time-of-day) is reporter-picked at submission,
  never model-inferred -- so the filters are trustworthy.

## 4. Back to `/chat` -- ask about the board itself

Ask: *"Have neighbors reported anything at 16th and Mission? Give me one combined
answer with the official crash count too."*

This is the single best moment in the demo. The model calls both `top_intersections`
(official) and `get_community_reports` (self-reported), and -- even when explicitly
asked for "one combined answer" -- keeps the two numbers labeled and separate
instead of adding them together. That's the project's core principle
(official vs. self-reported evidence is never blended) surviving a direct adversarial
nudge to blend it.

## 5. The letter drafter -- reconciliation, written down

Back on the intersection page, click "Draft a letter." Walk through the output:
official DataSF stats and community reports are both present, explicitly labeled by
source, with a concrete ask at the end. Mention: nothing sends automatically --
a human reviews, edits, and sends it themselves.

## 6. `/journal` -- "here's everything that went wrong"

Close here, not on a feature page. Pick one or two entries to point at live:

- **The pedestrian undercount** (`type_of_collision='Vehicle/Pedestrian'` missed
  ~30% of real pedestrian crashes in the Mission) -- a bug found and fixed
  *before* anyone asked, by checking the data by hand instead of trusting the
  obvious field name.
- **The 17th Ave vs. 17th St catch** -- a user review catching a dedup bug that
  would've silently merged two different real SF streets.
- **The severity_breakdown gap** -- a failing eval that turned out to be failing
  because no tool existed to honestly answer the question, not because of a
  prompt tweak.

The point of ending here: the build process itself, including what broke, is the
evidence of engagement -- not just the finished feature list.

## If asked...

- **"Why Gemini, not Claude?"** -- Explicit choice to prototype against a free-tier
  model first; the architecture is provider-agnostic by construction
  (`tools/crash_tools.py` has zero model-specific code -- only `llm_gemini.py` /
  `geminiChat.ts` would change to swap providers).
- **"Why two codebases (Python + TypeScript)?"** -- Python is the research/eval
  side; the live site's Next.js functions run on Node, not Python, so the same
  logic is ported, not shared. Documented tradeoff, not an oversight -- see the
  journal entry for that day.
- **"What's the biggest thing still missing?"** -- The "why is this intersection
  dangerous / what could help here specifically" layer is reference material
  (`/countermeasures`), not a computed-per-location answer yet -- no tool matches
  a location's actual contributing-factor data to a specific treatment. Said
  plainly on the homepage and the countermeasures page itself, not hidden.
- **"How do you know the eval results are real, not cherry-picked?"** -- Ground
  truth in `evals/ground_truth.py` is computed independently of the tools it's
  checking, specifically so a shared bug in both wouldn't look like a pass. Dated
  result snapshots are committed in `evals/results/`, not just a "trust me" number.
