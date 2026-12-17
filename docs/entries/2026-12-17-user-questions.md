---
title: "16 questions, not a feature list"
date: 2026-12-17
summary: "Writing down what a volunteer coordinator would actually ask before writing any tool code — and what got cut."
---

## Why start here instead of with code

It's tempting to jump straight to "what tools does Claude need." But a tool
list written before the questions is a guess about what matters. Writing
the questions first — in the coordinator's words, not the data's — is what
actually defines the spec: [`docs/user-questions.md`](https://github.com/luluisabelle/sf-safe-streets/blob/main/docs/user-questions.md)
has the full list of 16, grouped by the kind of work each one supports (finding
risk, checking against official data, explaining why, suggesting what to
do, surfacing data caveats, turning it into outreach, prioritizing with
limited time).

## What almost made the list, and why it did or didn't

- **Victim age/demographic breakdown** — made the cut. It's a real equity
  angle Vision Zero organizations actually use, and it's answerable
  directly from the Victims Involved dataset. It's also the most sensitive
  field in scope, so it needs care in how it's surfaced later — but cutting
  it now would mean redesigning the data layer later to add it back.
- **"Has the city already made safety changes here?"** — didn't make the
  cut as a *built* feature, but made the list as an explicit **known gap**.
  None of the five DataSF datasets scoped so far capture this — it'd need a
  new data source (likely SFMTA capital project records), which is exactly
  the kind of scope creep the "start narrow" principle exists to prevent.
  Writing it down as a gap, instead of just dropping it, keeps it visible
  for later instead of forgotten.

## Next up

Step 3: answer these 16 questions by hand in a pandas notebook against the
raw DataSF CSVs — no Claude API calls yet. This is where the real tool
design happens: whatever is awkward to compute by hand (intersection name
matching, the contributing-factor fields behind "why is this dangerous",
how clean the coordinates actually are) will be awkward for a tool too.
