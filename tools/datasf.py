"""Fetch DataSF (Socrata) datasets with a simple on-disk cache.

No app token: fine at our query volume. Socrata's SoQL $where/$select/
$limit let us filter server-side instead of downloading full citywide
tables, which matters for the crash dataset (hundreds of thousands of rows
citywide, a few hundred once scoped to one neighborhood + mode).
"""

from __future__ import annotations

import hashlib
import json
from pathlib import Path

import pandas as pd
import requests

CACHE_DIR = Path(__file__).resolve().parent.parent / "data" / ".cache"
CACHE_DIR.mkdir(parents=True, exist_ok=True)

# dataset id -> Socrata resource id (data.sfgov.org)
DATASETS = {
    "crashes_injury": "ubvf-ztfx",  # Traffic Crashes Resulting in Injury
    "parties": "8gtc-pjc6",  # Parties Involved in Traffic Crashes
    "victims": "nwes-mmgh",  # Victims Involved in Traffic Crashes
    "crashes_fatality": "dau3-4s8f",  # Traffic Crashes Resulting in Fatality
    "high_injury_network_2022": "8vtn-qytr",  # 2022 High Injury Network
    "sfmta_projects": "6ibt-jpn7",  # SFMTA Projects - Polygons
}


def _cache_key(resource_id: str, params: dict) -> Path:
    raw = resource_id + json.dumps(params, sort_keys=True)
    digest = hashlib.sha1(raw.encode()).hexdigest()[:16]
    return CACHE_DIR / f"{resource_id}_{digest}.csv"


def fetch(
    name: str,
    where: str | None = None,
    select: str | None = None,
    limit: int = 50_000,
    force: bool = False,
    ensure_columns: list[str] | None = None,
) -> pd.DataFrame:
    """Fetch a DataSF dataset (by friendly name from DATASETS) as a DataFrame.

    Results are cached to data/.cache/ keyed by query params, so repeated
    notebook runs don't re-hit the API.

    Socrata's SODA API omits a field from a row's JSON entirely when it's
    null for that row -- so if every row in a filtered result happens to be
    null for some column, that column never appears in the DataFrame at
    all (not even as all-NaN). Pass the columns you'll reference via
    `ensure_columns` so a sparse/all-null result doesn't raise a KeyError
    downstream.
    """
    resource_id = DATASETS[name]
    params = {"$limit": limit}
    if where:
        params["$where"] = where
    if select:
        params["$select"] = select

    cache_path = _cache_key(resource_id, params)
    if cache_path.exists() and not force:
        df = pd.read_csv(cache_path, low_memory=False)
    else:
        url = f"https://data.sfgov.org/resource/{resource_id}.json"
        resp = requests.get(url, params=params, timeout=60)
        resp.raise_for_status()
        df = pd.DataFrame(resp.json())
        df.to_csv(cache_path, index=False)

    for col in ensure_columns or []:
        if col not in df.columns:
            df[col] = pd.NA
    return df
