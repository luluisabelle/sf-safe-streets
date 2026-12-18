---
title: "A rebrand, a real database, and the feature that changes what this project is"
date: 2026-12-17
summary: "SaFer Streets now has a face (a Golden Gate Bridge mark) and a backbone (real Postgres + Blob storage) for the feature that matters most: a bulletin board that reconciles neighbor reports with official data, never blending the two."
---

## SaFer Streets

Renamed the display name to **SaFer Streets** — "S" and "F" sized up, reading
as both "Safer" and "SF" at once. Added a simplified Golden Gate Bridge mark
in International Orange (`#C0362C`, the bridge's actual paint color) as a
shared SVG component, used in the nav, the homepage hero, and the favicon.
Same pattern as the earlier "drop Assistant from the name" change: this is a
display-name change, not an infrastructure one — the repo, Vercel project,
and deployed URL all stay `sf-safe-streets`.

Also fixed a real bug along the way: the chat page's markdown wasn't
rendering — `**bold**` and `* bullets *` were showing up as literal
characters. `react-markdown` v10 sanitizes link URLs by default and was
silently stripping the custom `location:` scheme the satellite-hover
feature depended on (verified directly against `defaultUrlTransform` — it
returned an empty string for the custom scheme). Fixed by switching to a
`#location:` fragment href, which has no protocol to sanitize away.

## The bulletin board

The idea: neighbors already post about dangerous intersections on
Facebook, but it gets lost in long threads instead of becoming anything
actionable. A bulletin board centralizes it — post an intersection with
evidence (photos, videos, a story), other neighbors add their own
experiences (explicitly flaggable as a near-miss), and a volunteer can
draft a letter to a city official straight from the page.

This is a different kind of feature than anything built so far. The chat
tool is stateless — every question starts fresh. This needs real
persistence. Provisioned through the Vercel Marketplace:

- **Neon Postgres** (`reports`, `experiences`, `report_media` tables) —
  accepting Neon's Marketplace terms was a deliberate pause-and-confirm
  moment, not something to click through silently on someone else's behalf.
- **Vercel Blob** for photo/video uploads, using the client-upload pattern
  (browser uploads directly to Blob; the server only issues a token and
  records the resulting URL against the report).

## The part that actually matters: reconciliation without blending

The sharpest idea in this feature isn't the posting — it's what happens
when drafting a letter. The draft route pulls two sources and keeps them
explicitly separate the whole way through:

1. **Official DataSF crash stats** — computed by calling the same
   `topIntersections` / `isOnHighInjuryNetwork` functions the chat tool
   uses, not re-derived or estimated.
2. **Self-reported community experiences** — counted directly from the
   `experiences` table, including how many are explicitly flagged as
   near-misses.

The prompt handed to Gemini tells it, explicitly, never to blend these
into one number or imply community reports are verified data. Tested end
to end: a real letter draft came back citing "14 recorded crashes,
severity-weighted score 19" from official records in one labeled section,
and "Another Neighbor submitted a near-miss report" in a separately
labeled section — exactly the structure asked for, not a single
undifferentiated pile of claims.

Consent is explicit before drafting even starts: a checkbox confirming the
person understands what the draft will reference and that sending it is
their call, not something the tool does for them — consistent with the
human-in-the-loop principle from day one. Nothing is ever sent
automatically.

## A real Next.js 16 gotcha

Both board routes read live database state, which conflicts with this
project's `cacheComponents: true` setting — Next tried to statically
prerender them at build time and failed with "uncached or runtime data
during prerendering." Fix was `export const instant = false` on each route
that must reflect current DB state rather than a build-time snapshot.

## Known gaps, on purpose

No moderation system yet — anyone can post, no verification step. No
geocoding — `location_text` is free text the reporter types, not
validated against DataSF's intersection data (though `neighborhood` is
validated against the real 41-name list, reusing `SF_NEIGHBORHOODS`).
These are real limitations for a production community tool, acceptable for
a narrow first version, and worth naming rather than hiding.

## Next up

The `get_community_reports` tool that lets the *chat* tool pull from this
same database — "6 neighbors reported near-misses here in the past month"
alongside official crash counts — is the natural next step, not yet built.
