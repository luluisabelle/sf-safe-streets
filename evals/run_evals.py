"""Run the eval set in evals/cases.py against the live tool-use loop.

    uv run python -m evals.run_evals

Writes a timestamped JSON report to evals/results/ and prints a summary.
"""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()

from evals.cases import EVAL_CASES  # noqa: E402
from tools.llm_gemini import MODEL, _client, run_turn  # noqa: E402

RESULTS_DIR = Path(__file__).resolve().parent / "results"


def _grade_with_llm(client, question: str, tool_log: list[tuple], final_text: str, rubric: str) -> tuple[bool, str]:
    transcript = [f"User question: {question}", "", "Tool calls made:"]
    for name, args, result in tool_log:
        transcript.append(f"- {name}({args}) -> {result}")
    transcript.append("")
    transcript.append(f"Final answer:\n{final_text}")

    prompt = (
        "You are grading an AI assistant's answer against a rubric. Read the transcript, "
        'then respond with exactly one line "VERDICT: PASS" or "VERDICT: FAIL" on its own, '
        "followed by a one or two sentence explanation.\n\n"
        f"Rubric: {rubric}\n\n"
        f"Transcript:\n{chr(10).join(transcript)}"
    )
    graded = client.interactions.create(model=MODEL, input=prompt)
    text = graded.output_text
    first_line = text.strip().split("\n", 1)[0].upper()
    return ("PASS" in first_line and "FAIL" not in first_line), text


def main() -> None:
    client = _client()
    results = []

    for case in EVAL_CASES:
        try:
            interaction, tool_log = run_turn(client, case.question, None)
            final_text = interaction.output_text
        except Exception as e:  # noqa: BLE001 -- a failed case is still a result
            results.append(
                {"id": case.id, "category": case.category, "passed": False, "detail": f"ERROR running case: {e}"}
            )
            print(f"[ERROR] {case.id}: {e}")
            continue

        if case.category == "factual":
            passed, detail = case.check(tool_log, final_text)
        else:
            passed, detail = _grade_with_llm(client, case.question, tool_log, final_text, case.rubric)

        results.append(
            {
                "id": case.id,
                "category": case.category,
                "passed": passed,
                "detail": detail,
                "tool_calls": [name for name, _, _ in tool_log],
                "final_text": final_text,
            }
        )
        print(f"[{'PASS' if passed else 'FAIL'}] {case.id}: {detail[:160]}")

    n_pass = sum(r["passed"] for r in results)
    print(f"\n{n_pass}/{len(results)} passed")

    RESULTS_DIR.mkdir(exist_ok=True)
    out_path = RESULTS_DIR / f"{datetime.now(timezone.utc).strftime('%Y-%m-%dT%H%M%SZ')}.json"
    out_path.write_text(json.dumps({"model": MODEL, "results": results}, indent=2))
    print(f"wrote {out_path}")


if __name__ == "__main__":
    main()
