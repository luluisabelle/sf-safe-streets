---
title: "One feed per intersection, two ways to look at it, and a crash caught by actually loading the page"
date: 2026-12-18
summary: "Merged reports and experiences into a single timeline, added a sortable/filterable data view with reporter-picked classification -- and a server crash that curl alone would have hidden."
---

## Separating reports from experiences was the wrong call

Right after making the intersection the primary entity, the detail page
still showed two visually separate sections: "N reports" as cards, then a
second "N neighbors reported experiences" section below it. The feedback
was immediate: splitting them back out defeats the point of merging
everything under one intersection in the first place. Everything posted
about a corner -- a full report or a quick added experience -- is now one
merged, chronologically sorted feed.

## Two views, by design

The feed has two toggleable views now:

- **Bulletin view** -- the full-content card feed, for reading what
  actually happened.
- **Data view** -- one row per report/experience, sortable by date, type,
  time of day, and near-miss status, with filters. This is the "how many
  of these were X" view a volunteer organizing outreach actually wants.

Classification (type of incident, date, time of day) is picked by the
reporter from a dropdown at submission -- not inferred by a model. This
was a deliberate choice over having Gemini suggest a category: the data
view's filters need to be trustworthy, and a wrong auto-suggested category
that a reporter didn't catch would quietly corrupt exactly the numbers this
feature exists to make reliable. No LLM call happens anywhere in this
flow.

## The bug curl couldn't see

After building this, I tested the new API routes directly with curl and
they worked. I did **not** load `/board/[id]` itself and look at the
result -- I just grepped the raw HTML for expected text, saw nothing, and
assumed it was a Suspense-related rendering quirk I'd seen elsewhere in
this codebase (true for `/board/new`, which genuinely only renders after
client-side hydration because of `useSearchParams`).

It wasn't a quirk here -- the page was actually crashing server-side.
Next.js's error boundary was swallowing it into an opaque digest with no
visible message, which is why a passive text search missed it. Reading the
actual server log turned up the real cause:

```
TypeError: b.created_at.localeCompare is not a function
```

The Neon driver returns `TIMESTAMPTZ`/`DATE` columns as native JS `Date`
objects, not strings, even though every interface in this codebase had
been typed as `string` for them. That assumption had been silently true
until now only because nothing had ever called a string method on one of
those fields in application code -- sorting was always done in SQL. The
new merged-feed sort (`.sort((a, b) => b.created_at.localeCompare(...))`)
was the first place that assumption got tested, and it broke immediately.

Fixed by normalizing both `created_at` and `incident_date` to ISO strings
at the server-component boundary, right where the DB rows get turned into
the shape sent to the client, instead of carrying the ambiguous
Date-or-string type any further downstream.

The lesson that's going in the project's running list: a route returning
200 and a grep finding nothing are not the same as "it works" -- load the
actual page and read the server log, especially right after introducing
the first JS-side operation on a value that's only ever touched SQL
before.
