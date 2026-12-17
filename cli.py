"""The dumbest working version: a terminal loop that lets Claude (for now,
Gemini -- see docs/entries for why) answer questions about Mission
pedestrian crashes using the three tools in tools/crash_tools.py.

Usage:
    uv run python cli.py
"""

from dotenv import load_dotenv

load_dotenv()

from tools.llm_gemini import _client, run_turn  # noqa: E402 -- load_dotenv must run first


def main() -> None:
    client = _client()
    previous_interaction_id = None

    print("SF Safe Streets -- ask about pedestrian crashes in the Mission. Ctrl-D to quit.\n")
    while True:
        try:
            user_input = input("> ").strip()
        except EOFError:
            print()
            break
        if not user_input:
            continue

        interaction, tool_log = run_turn(client, user_input, previous_interaction_id)
        previous_interaction_id = interaction.id

        for name, args, result in tool_log:
            print(f"  [tool] {name}({args}) -> {result}")
        print(interaction.output_text)
        print()


if __name__ == "__main__":
    main()
