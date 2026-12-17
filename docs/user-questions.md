# User questions

The questions a pedestrian-safety advocacy volunteer coordinator would
actually ask, grouped by the kind of work each one supports. This is the
spec the rest of the build (tools, evals) has to satisfy — if a tool can't
answer one of these, the tool isn't done.

## Finding and ranking risk

1. What are the most dangerous intersections/corridors for pedestrians in
   the Mission over the last N years?
2. Is crash frequency at a given street/intersection trending up or down
   over the last 2–3 years?
3. Comparing two intersections, which is more dangerous, and by what
   measure?

## Checking against official data

4. Is this intersection/corridor on the city's official High Injury
   Network?
5. Are there streets with a lot of pedestrian crashes that are *not* on the
   HIN — i.e., flying under the radar?

## Why it's dangerous

6. What's the dominant contributing factor at this intersection (e.g.
   left-turning vehicles, speeding, poor visibility, dark/wet conditions)?
7. What time of day / day of week do most crashes here happen?
8. What fraction of crashes here involved a hit-and-run?
9. What's the age breakdown of pedestrian victims at this intersection?
   (equity angle — Vision Zero orgs use this; most sensitive field in
   scope, handle carefully)

## What's already been done

10. Has the city already made a safety change at this location — a capital
    project or a Quick-Build — and is it completed or still in planning?
    Answerable via the SFMTA Projects - Polygons dataset (see caveats
    below). This was flagged as an unanswerable known gap when the
    question list was first written; closing it matters because
    recommending a fix that's already built would undercut the whole
    tool's credibility.

## What's plausible to do about it

11. Given the dominant contributing factor here — and given what's already
    been done (previous question) — what are standard countermeasures
    that address it?

## Data trust (surfacing caveats, not hiding them)

12. How many crashes near this location lack valid coordinates — i.e.,
    might be undercounted or misplaced?
13. How many crashes here involved only minor injuries, meaning they
    wouldn't show up on the HIN at all?

## Turning it into outreach

14. Draft a message to a district supervisor making the case for attention
    to this intersection, citing the data.
15. Give me a one-paragraph summary I could read aloud at a community
    meeting about the top 3 dangerous intersections in the neighborhood.

## Prioritization under limited volunteer time

16. Given limited time this month, which 2–3 locations should the group
    focus on first, and why?
