"""The tool-use functions Claude (or, for now, Gemini) calls to answer
questions about pedestrian crashes. Every function here does real
computation and returns already-aggregated results — the model never
counts or sums rows itself. Logic matches what was validated by hand in
notebooks/01_explore_mission_pedestrian_crashes.ipynb.
"""

from __future__ import annotations

import pandas as pd

from tools.datasf import fetch

SEVERITY_WEIGHT = {
    "Fatal": 5,
    "Injury (Severe)": 3,
    "Injury (Other Visible)": 2,
    "Injury (Complaint of Pain)": 1,
}

SUPPORTED_MODES = {"pedestrian": "Vehicle/Pedestrian"}


def _normalize_intersection(row: pd.Series) -> str:
    a, b = row["primary_rd"], row["secondary_rd"]
    if pd.isna(b) or b == "":
        return a
    return " & ".join(sorted([a, b]))


def _where_clause(neighborhood: str, mode: str, start_date: str, end_date: str) -> str:
    if mode not in SUPPORTED_MODES:
        raise ValueError(
            f"mode must be one of {list(SUPPORTED_MODES)} (narrow scope for now)"
        )
    collision_type = SUPPORTED_MODES[mode]
    return (
        f"analysis_neighborhood='{neighborhood}' AND type_of_collision='{collision_type}' "
        f"AND collision_date >= '{start_date}' AND collision_date <= '{end_date}'"
    )


def _scoped_crashes(neighborhood: str, mode: str, start_date: str, end_date: str) -> pd.DataFrame:
    where = _where_clause(neighborhood, mode, start_date, end_date)
    df = fetch("crashes_injury", where=where, limit=5000)
    df["loc"] = df.apply(_normalize_intersection, axis=1)
    df["sev_weight"] = df["collision_severity"].map(SEVERITY_WEIGHT).fillna(1)
    return df


def get_crashes(neighborhood: str, start_date: str, end_date: str, mode: str = "pedestrian") -> dict:
    """Pedestrian crashes in a neighborhood within a date range.

    Returns a capped list of individual crash records plus the total count,
    so the model can cite specifics without the model itself tallying rows.
    """
    df = _scoped_crashes(neighborhood, mode, start_date, end_date)
    records = df.sort_values("collision_date", ascending=False).head(50)
    return {
        "neighborhood": neighborhood,
        "mode": mode,
        "start_date": start_date,
        "end_date": end_date,
        "total_count": len(df),
        "returned_count": len(records),
        "truncated": len(df) > len(records),
        "crashes": [
            {
                "date": r["collision_date"][:10],
                "location": r["loc"],
                "severity": r["collision_severity"],
                "primary_collision_factor": r["vz_pcf_description"],
                "lighting": r["lighting"],
            }
            for _, r in records.iterrows()
        ],
    }


def top_intersections(
    neighborhood: str, start_date: str, end_date: str, mode: str = "pedestrian", n: int = 5
) -> dict:
    """Rank locations in a neighborhood by a severity-weighted crash score.

    Score weights: fatal=5, severe=3, other-visible=2, complaint-of-pain=1.
    Not just a raw crash count -- a corner with 3 severe injuries outranks
    one with 10 complaints-of-pain.
    """
    df = _scoped_crashes(neighborhood, mode, start_date, end_date)
    by_loc = (
        df.groupby("loc")
        .agg(crash_count=("unique_id", "count"), severity_score=("sev_weight", "sum"))
        .sort_values("severity_score", ascending=False)
        .head(n)
    )
    return {
        "neighborhood": neighborhood,
        "mode": mode,
        "start_date": start_date,
        "end_date": end_date,
        "scoring_note": "severity-weighted: fatal=5, severe=3, other_visible=2, complaint_of_pain=1",
        "locations": [
            {"location": loc, "crash_count": int(row.crash_count), "severity_score": int(row.severity_score)}
            for loc, row in by_loc.iterrows()
        ],
    }


def is_on_high_injury_network(
    neighborhood: str, start_date: str, end_date: str, location: str, mode: str = "pedestrian"
) -> dict:
    """Check whether crashes at a location can be matched to the 2022 High
    Injury Network, via the CNN segment ID both datasets share.

    Known limitation (confirmed in the exploration notebook): roughly half
    of crash records have no segment key at all, so this can only answer
    confidently for the subset that does -- it must not be read as "not on
    the HIN" when the true answer is "unknown."
    """
    df = _scoped_crashes(neighborhood, mode, start_date, end_date)
    at_location = df[df["loc"] == location]
    if at_location.empty:
        return {
            "location": location,
            "crashes_in_scope": 0,
            "note": "No crashes matched this location string in this scope -- check spelling/scope.",
        }

    hin = fetch("high_injury_network_2022", limit=50000)

    def norm_key(x):
        try:
            return str(int(float(x)))
        except (ValueError, TypeError):
            return None

    hin_keys = set(hin["cnn_sgmt_pkey"].map(norm_key).dropna())
    crash_keys = at_location["cnn_sgmt_fkey"].map(norm_key)
    has_key = crash_keys.notna()
    matched = crash_keys.isin(hin_keys)

    return {
        "location": location,
        "crashes_in_scope": len(at_location),
        "crashes_with_a_segment_id": int(has_key.sum()),
        "confirmed_on_2022_hin": int(matched.sum()),
        "unknown_no_segment_id": int((~has_key).sum()),
        "caveat": (
            "Confirmation is only possible for crashes with a CNN segment ID. "
            "A crash with no segment ID is unknown, not 'not on the HIN' -- "
            "do not report it as off-network."
        ),
    }
