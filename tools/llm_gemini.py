"""Gemini-specific glue: tool schemas, the function-call loop, and the
system prompt. This is the one file that should need to change if/when
this swaps to the Claude API -- tools/crash_tools.py stays provider-agnostic.
"""

from __future__ import annotations

import datetime
import json
import os

from google import genai
from google.genai import types as genai_types

from tools.crash_tools import get_crashes, is_on_high_injury_network, top_intersections

MODEL = "gemini-3.5-flash-lite"

TOOL_FUNCTIONS = {
    "get_crashes": get_crashes,
    "top_intersections": top_intersections,
    "is_on_high_injury_network": is_on_high_injury_network,
}

TOOL_DECLARATIONS = [
    {
        "type": "function",
        "name": "get_crashes",
        "description": (
            "List individual pedestrian crashes in a neighborhood within a date range, "
            "most recent first. Returns up to 50 records plus a total count."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "neighborhood": {"type": "string", "description": "Only 'Mission' is supported right now."},
                "start_date": {"type": "string", "description": "YYYY-MM-DD"},
                "end_date": {"type": "string", "description": "YYYY-MM-DD"},
                "mode": {"type": "string", "description": "Only 'pedestrian' is supported right now."},
            },
            "required": ["neighborhood", "start_date", "end_date"],
        },
    },
    {
        "type": "function",
        "name": "top_intersections",
        "description": (
            "Rank locations in a neighborhood by a severity-weighted pedestrian-crash score "
            "(fatal=5, severe=3, other_visible=2, complaint_of_pain=1), not just raw count."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "neighborhood": {"type": "string", "description": "Only 'Mission' is supported right now."},
                "start_date": {"type": "string", "description": "YYYY-MM-DD"},
                "end_date": {"type": "string", "description": "YYYY-MM-DD"},
                "mode": {"type": "string", "description": "Only 'pedestrian' is supported right now."},
                "n": {"type": "integer", "description": "How many top locations to return. Default 5."},
            },
            "required": ["neighborhood", "start_date", "end_date"],
        },
    },
    {
        "type": "function",
        "name": "is_on_high_injury_network",
        "description": (
            "Check whether pedestrian crashes at a specific location (as returned by "
            "top_intersections, e.g. '16TH ST & MISSION ST') can be matched to the city's "
            "2022 High Injury Network. About half of crashes can't be matched either way -- "
            "those come back as 'unknown', which is a real, distinct answer from 'not on the network'."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "neighborhood": {"type": "string", "description": "Only 'Mission' is supported right now."},
                "start_date": {"type": "string", "description": "YYYY-MM-DD"},
                "end_date": {"type": "string", "description": "YYYY-MM-DD"},
                "location": {"type": "string", "description": "e.g. '16TH ST & MISSION ST'"},
                "mode": {"type": "string", "description": "Only 'pedestrian' is supported right now."},
            },
            "required": ["neighborhood", "start_date", "end_date", "location"],
        },
    },
]


def system_instruction() -> str:
    today = datetime.date.today().isoformat()
    return f"""You are a research assistant for a volunteer at a pedestrian-safety
advocacy group in San Francisco's Mission neighborhood. Today's date is {today}.

Rules:
- Your tools already compute every count, ranking, and join. Never recompute,
  re-sum, or re-rank numbers yourself -- state exactly what a tool returned.
- Every number in your answer must come from a tool call you actually made in
  this conversation. Do not state a crash count, ranking, or HIN status
  without having called a tool for it.
- Only neighborhood="Mission" and mode="pedestrian" are supported. Say so
  plainly if asked about anything else, instead of guessing.
- The HIN check has a real data limitation: roughly half of crashes have no
  segment ID, so "unknown" is a genuine answer, not "not on the network."
  Always state unknowns as unknowns when they come up.
- Pick start_date/end_date yourself from the user's question (e.g. "last 5
  years" means 5 complete calendar years ending last year, not including the
  partial current year, to avoid making the most recent year look falsely low).
"""


def _client() -> genai.Client:
    if not os.environ.get("GEMINI_API_KEY"):
        raise RuntimeError(
            "GEMINI_API_KEY is not set. Add it to .env (see project README) and retry."
        )
    # Explicit timeout: without one, a slow/overloaded model can hang the
    # process indefinitely instead of raising a catchable error.
    return genai.Client(http_options=genai_types.HttpOptions(timeout=30_000))


def run_turn(client: genai.Client, user_input: str, previous_interaction_id: str | None):
    """Run one user turn to completion, handling any tool calls, and return
    the final interaction plus a log of (tool_name, args, result) for display.
    """
    tool_log = []
    kwargs = {
        "model": MODEL,
        "system_instruction": system_instruction(),
        "tools": TOOL_DECLARATIONS,
        "input": user_input,
    }
    if previous_interaction_id:
        kwargs["previous_interaction_id"] = previous_interaction_id
    interaction = client.interactions.create(**kwargs)

    while True:
        function_calls = [s for s in interaction.steps if s.type == "function_call"]
        if not function_calls:
            return interaction, tool_log

        results = []
        for call in function_calls:
            fn = TOOL_FUNCTIONS[call.name]
            try:
                output = fn(**call.arguments)
            except Exception as e:  # noqa: BLE001 -- surface any tool failure to the model
                output = {"error": str(e)}
            tool_log.append((call.name, call.arguments, output))
            results.append(
                {
                    "type": "function_result",
                    "name": call.name,
                    "call_id": call.id,
                    "result": [{"type": "text", "text": json.dumps(output)}],
                }
            )

        interaction = client.interactions.create(
            model=MODEL,
            system_instruction=system_instruction(),
            tools=TOOL_DECLARATIONS,
            previous_interaction_id=interaction.id,
            input=results,
        )
