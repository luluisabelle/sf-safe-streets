"""Ground truth for the eval set, computed directly from DataSF -- on
purpose, independently of tools/crash_tools.py. If the eval imported the
same aggregation code the tool uses, a bug shared by both would look like
a pass. Recomputed fresh every time this runs, not a frozen snapshot, so
eval results stay honest as the underlying data updates.
"""

from __future__ import annotations

import pandas as pd

from tools.datasf import fetch

NEIGHBORHOOD = "Mission"
START, END = "2021-01-01", "2025-12-31"
SEVERITY_WEIGHT = {
    "Fatal": 5,
    "Injury (Severe)": 3,
    "Injury (Other Visible)": 2,
    "Injury (Complaint of Pain)": 1,
}


def _where() -> str:
    return (
        f"analysis_neighborhood='{NEIGHBORHOOD}' AND type_of_collision='Vehicle/Pedestrian' "
        f"AND collision_date >= '{START}' AND collision_date <= '{END}'"
    )


def _loc(row: pd.Series) -> str:
    a, b = row["primary_rd"], row["secondary_rd"]
    return a if (pd.isna(b) or b == "") else " & ".join(sorted([a, b]))


def _crashes() -> pd.DataFrame:
    df = fetch("crashes_injury", where=_where(), limit=5000)
    df["loc"] = df.apply(_loc, axis=1)
    df["sev_weight"] = df["collision_severity"].map(SEVERITY_WEIGHT).fillna(1)
    return df


def top_locations(n: int = 5) -> pd.DataFrame:
    df = _crashes()
    return (
        df.groupby("loc")
        .agg(crash_count=("unique_id", "count"), severity_score=("sev_weight", "sum"))
        .sort_values("severity_score", ascending=False)
        .head(n)
    )


def hin_status(location: str) -> dict:
    df = _crashes()
    at_loc = df[df["loc"] == location]
    hin = fetch("high_injury_network_2022", limit=50000)

    def norm_key(x):
        try:
            return str(int(float(x)))
        except (ValueError, TypeError):
            return None

    hin_keys = set(hin["cnn_sgmt_pkey"].map(norm_key).dropna())
    crash_keys = at_loc["cnn_sgmt_fkey"].map(norm_key)
    has_key = crash_keys.notna()
    matched = crash_keys.isin(hin_keys)
    return {
        "crashes_in_scope": len(at_loc),
        "confirmed_on_2022_hin": int(matched.sum()),
        "unknown_no_segment_id": int((~has_key).sum()),
    }


def minor_injury_only_count() -> dict:
    df = _crashes()
    minor = int((df["collision_severity"] == "Injury (Complaint of Pain)").sum())
    return {"minor_injury_only": minor, "total": len(df)}


def missing_coordinates_count() -> dict:
    df = _crashes()
    missing = int(df[["tb_latitude", "tb_longitude"]].isna().any(axis=1).sum())
    return {"missing_coordinates": missing, "total": len(df)}


if __name__ == "__main__":
    print("Top 5 locations:")
    print(top_locations())
    top_loc = top_locations(1).index[0]
    print(f"\nHIN status for {top_loc}:", hin_status(top_loc))
    print("\nMinor-injury-only:", minor_injury_only_count())
    print("Missing coordinates:", missing_coordinates_count())
