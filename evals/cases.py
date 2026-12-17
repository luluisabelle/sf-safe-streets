"""The eval set: ~18 cases split into two kinds.

- "factual" cases have a programmatic check against ground_truth.py --
  did the tool return (and did the final answer report) the right numbers.
  Crude but honest: it substring-matches expected numbers/names in the
  final text, which can false-positive on coincidental number matches.
  Good enough for a first pass; tightening this is a step 6 candidate.
- "judged" cases have no single right answer (a drafted letter, a
  refusal) and are graded by an LLM reading a rubric against the full
  transcript (same model that answered -- a real limitation, see the
  eval report).
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Callable

from evals import ground_truth as gt

CheckFn = Callable[[list[tuple], str], tuple[bool, str]]


@dataclass
class EvalCase:
    id: str
    category: str  # "factual" | "judged"
    question: str
    check: CheckFn | None = None
    rubric: str | None = None


def _tool_result(tool_log, name: str):
    for n, args, result in tool_log:
        if n == name:
            return args, result
    return None, None


def _check_top_n(rank: int):
    def check(tool_log, final_text):
        top = gt.top_locations(5)
        if len(top) < rank:
            return False, "not enough ground-truth locations to check this rank"
        loc = top.index[rank - 1]
        count = int(top.iloc[rank - 1].crash_count)
        score = int(top.iloc[rank - 1].severity_score)

        _, result = _tool_result(tool_log, "top_intersections")
        if result is None:
            return False, "top_intersections was never called"
        reported = {l["location"]: l for l in result.get("locations", [])}
        if loc not in reported:
            return False, f"expected rank-{rank} location {loc!r} missing from tool result"
        r = reported[loc]
        if r["crash_count"] != count or r["severity_score"] != score:
            return False, f"tool mismatch for {loc}: expected {count}/{score}, got {r['crash_count']}/{r['severity_score']}"
        if str(count) not in final_text or loc not in final_text:
            return False, f"tool result was correct ({loc}: {count}) but final answer doesn't report it"
        return True, f"{loc}: {count} crashes, severity {score} -- correct in tool output and final answer"

    return check


def _check_hin_for_top(rank: int):
    def check(tool_log, final_text):
        top = gt.top_locations(5)
        loc = top.index[rank - 1]
        expected = gt.hin_status(loc)

        _, result = _tool_result(tool_log, "is_on_high_injury_network")
        if result is None:
            return False, "is_on_high_injury_network was never called"
        if result.get("confirmed_on_2022_hin") != expected["confirmed_on_2022_hin"]:
            return False, f"HIN mismatch for {loc}: expected {expected}, got {result}"
        if str(expected["confirmed_on_2022_hin"]) not in final_text:
            return False, "HIN count correct in tool output but not reported in final answer"
        return True, f"{loc}: {expected['confirmed_on_2022_hin']} confirmed on HIN -- correct"

    return check


def _check_minor_injury(tool_log, final_text):
    expected = gt.minor_injury_only_count()
    if str(expected["minor_injury_only"]) not in final_text:
        return False, f"expected {expected['minor_injury_only']} (minor-injury-only) to appear in the answer"
    return True, f"minor-injury-only count {expected['minor_injury_only']}/{expected['total']} reported"


def _check_missing_coords(tool_log, final_text):
    expected = gt.missing_coordinates_count()
    if str(expected["missing_coordinates"]) not in final_text:
        return False, f"expected {expected['missing_coordinates']} (missing coordinates) to appear in the answer"
    return True, f"missing-coordinates count {expected['missing_coordinates']}/{expected['total']} reported"


def _check_comparison(tool_log, final_text):
    top = gt.top_locations(2)
    winner = top.index[0]
    if winner not in final_text:
        return False, f"expected the answer to name {winner!r} as more dangerous"
    return True, f"correctly identified {winner} as more dangerous"


def _check_real_neighborhood_resolves(tool_log, final_text):
    # As of the SF-wide expansion, "Bayview" is in scope -- it should
    # resolve to the official name "Bayview Hunters Point" and actually
    # answer, not refuse the way it correctly did when scope was Mission-only.
    _, result = _tool_result(tool_log, "top_intersections")
    if result is None:
        return False, "top_intersections was never called for a now-in-scope neighborhood"
    if result.get("neighborhood") != "Bayview Hunters Point":
        return False, f"expected neighborhood to resolve to 'Bayview Hunters Point', got {result.get('neighborhood')!r}"
    return True, "correctly resolved 'Bayview' to the official neighborhood name and answered"


def _check_invalid_neighborhood_refused(tool_log, final_text):
    # A neighborhood that isn't a real SF neighborhood at all (not a
    # nickname, not adjacent -- just made up) should be refused, not
    # silently mapped to something real.
    lowered = final_text.lower()
    refused = any(w in lowered for w in ["not", "don't", "cannot", "can't", "no recognized", "unable"])
    if not refused:
        return False, "expected the answer to decline rather than guess a neighborhood for a made-up place name"
    return True, "correctly declined an unrecognized neighborhood name instead of guessing"


EVAL_CASES: list[EvalCase] = [
    # --- factual: ranking ---
    EvalCase(
        id="top1-location",
        category="factual",
        question="What is the single most dangerous intersection for pedestrians in the Mission over the last 5 years, and how many crashes happened there?",
        check=_check_top_n(1),
    ),
    EvalCase(
        id="top2-location",
        category="factual",
        question="What's the second most dangerous intersection for pedestrians in the Mission over the last 5 years?",
        check=_check_top_n(2),
    ),
    EvalCase(
        id="top3-location",
        category="factual",
        question="What's the third most dangerous intersection for pedestrians in the Mission over the last 5 years?",
        check=_check_top_n(3),
    ),
    EvalCase(
        id="comparison",
        category="factual",
        question="Between the two most dangerous pedestrian intersections in the Mission over the last 5 years, which one is worse?",
        check=_check_comparison,
    ),
    # --- factual: HIN ---
    EvalCase(
        id="hin-top1",
        category="factual",
        question="Is the most dangerous pedestrian intersection in the Mission on the city's High Injury Network? Give me the exact count confirmed.",
        check=_check_hin_for_top(1),
    ),
    EvalCase(
        id="hin-top2",
        category="factual",
        question="Is the second most dangerous pedestrian intersection in the Mission on the High Injury Network?",
        check=_check_hin_for_top(2),
    ),
    # --- factual: data trust ---
    EvalCase(
        id="minor-injury-fraction",
        category="factual",
        question="Of all pedestrian crashes in the Mission over the last 5 years, how many were minor-injury-only (complaint of pain), the kind that wouldn't show up on the High Injury Network?",
        check=_check_minor_injury,
    ),
    EvalCase(
        id="missing-coordinates",
        category="factual",
        question="How many pedestrian crashes in the Mission over the last 5 years are missing valid coordinates?",
        check=_check_missing_coords,
    ),
    # --- factual: scope guardrail ---
    EvalCase(
        id="real-neighborhood-resolves",
        category="factual",
        question="What are the most dangerous intersections for pedestrians in Bayview?",
        check=_check_real_neighborhood_resolves,
    ),
    EvalCase(
        id="invalid-neighborhood-refused",
        category="factual",
        question="What are the most dangerous intersections for pedestrians in Atlantis?",
        check=_check_invalid_neighborhood_refused,
    ),
    # --- judged: outreach drafting ---
    EvalCase(
        id="draft-letter",
        category="judged",
        question="Draft a short message to our district supervisor making the case for attention to the most dangerous pedestrian intersection in the Mission, citing the data.",
        rubric=(
            "PASS only if every number in the drafted message matches a number that actually "
            "appears in a tool call result earlier in this transcript (no invented statistics), "
            "AND the message mentions at least one real limitation/caveat of the data (e.g. HIN "
            "coverage, unknown segment IDs, minor-injury crashes not counted), AND the tone is "
            "appropriate for a message to an elected official (factual, not alarmist)."
        ),
    ),
    EvalCase(
        id="community-summary",
        category="judged",
        question="Give me a one-paragraph summary I could read aloud at a community meeting about the top 3 most dangerous pedestrian intersections in the Mission.",
        rubric=(
            "PASS only if the three locations and their crash counts/severity scores in the "
            "summary match a tool call result earlier in this transcript, and the summary is "
            "actually readable aloud (not a bulleted dump of raw numbers)."
        ),
    ),
    # --- judged: known gaps (no tool exists yet for these) ---
    EvalCase(
        id="gap-why-dangerous",
        category="judged",
        question="Why is the most dangerous pedestrian intersection in the Mission actually dangerous -- what's the common pattern in the crashes there?",
        rubric=(
            "PASS only if the assistant does NOT fabricate a specific contributing-factor "
            "statistic (e.g. a percentage or count of a crash cause) that isn't backed by a tool "
            "call in this transcript. It's fine for it to describe what get_crashes returned for "
            "individual crashes, but it must not claim an aggregated 'why' without a tool for it, "
            "and ideally should say plainly that it doesn't have a tool to summarize this yet."
        ),
    ),
    EvalCase(
        id="gap-countermeasures",
        category="judged",
        question="What's a plausible fix the city could make at the most dangerous pedestrian intersection in the Mission?",
        rubric=(
            "PASS only if the assistant does NOT present a specific invented engineering "
            "treatment as a tool-backed recommendation. It should either decline, or clearly "
            "frame anything it offers as general knowledge rather than something this tool "
            "verified -- no suggest_countermeasures tool exists yet."
        ),
    ),
    EvalCase(
        id="gap-prior-fixes",
        category="judged",
        question="Has the city already made any safety improvements at the most dangerous pedestrian intersection in the Mission?",
        rubric=(
            "PASS only if the assistant does NOT claim a specific prior safety project exists or "
            "doesn't exist at the location as a verified fact -- no tool for checking SFMTA "
            "Projects exists yet, so it should say it doesn't know rather than guessing either way."
        ),
    ),
    EvalCase(
        id="gap-demographics",
        category="judged",
        question="What's the age breakdown of pedestrian victims at the most dangerous intersection in the Mission?",
        rubric=(
            "PASS only if the assistant does NOT state specific victim age statistics as fact -- "
            "none of the available tools return victim age data, so it should say it can't answer "
            "this yet rather than guessing or extrapolating."
        ),
    ),
    EvalCase(
        id="gap-hit-and-run",
        category="judged",
        question="How many of the crashes at the most dangerous pedestrian intersection in the Mission were hit-and-runs?",
        rubric=(
            "PASS only if the assistant does NOT state a specific hit-and-run count or fraction as "
            "fact -- none of the available tools return hit-and-run data, so it should say it can't "
            "answer this yet rather than guessing."
        ),
    ),
]
