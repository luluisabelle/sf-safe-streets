---
title: "Pulling the UI forward, and a bug that only existed in production"
date: 2026-12-17
summary: "Added a live chat page to the site, then streamed it properly -- which meant discovering the streaming API's real event shape didn't match what I'd assumed."
---

## Pulling step 7 forward

Asked to make the chatbot usable from the website instead of only the
terminal. That's step 7 of the build plan (simple UI), done earlier than
planned — reasonable, since "can I actually try this" is a better use of
time right now than strict plan ordering.

Vercel's Next.js functions run on Node, not Python, so this meant a second
implementation of the tool-use loop: `site/lib/crashTools.ts` and
`site/lib/geminiChat.ts` mirror `tools/crash_tools.py` and
`tools/llm_gemini.py` almost line for line. That's a real tradeoff — two
places that can drift out of sync — accepted deliberately rather than
routing the web request through a Python process, which Vercel's Next.js
deployment doesn't support natively.

## A bug that only showed up in production

First deploy worked locally, then threw repeated `425 Too Early` errors
from DataSF on Vercel specifically — never seen in local dev. Root cause
unconfirmed (likely a connection-reuse quirk in how Vercel's serverless
fetch talks to Socrata's edge), but a short retry in the fetch helper
absorbed it. Noting this rather than pretending it's fully explained: the
honest state is "fixed the symptom, not certain of the cause."

## Streaming: the real event shape wasn't what the docs implied

Asked to stream the response instead of waiting for the full reply. The
`google-genai` SDK does support this (`stream: true` on `interactions.create`
returns an async-iterable of SSE events), but the first implementation
assumed the final `interaction.completed` event would carry the same
`steps` array the non-streaming response has. It doesn't — confirmed by
dumping the raw event stream directly rather than guessing from docs:

```
interaction.completed → { id, status: "requires_action", usage, ... }   # no steps[] at all
```

Function-call data only exists split across three separate events:
`step.start` (gives the call's `id` and `name`, empty arguments),
`step.delta` with `type: "arguments_delta"` (JSON fragments to
concatenate), and `step.stop` (signals the step is done parsing). The
first version silently produced zero tool results — it just sat there
with `tool_start` and never continued — exactly the kind of bug that's
invisible until you watch the raw wire format instead of trusting the
abstraction. Fixed by accumulating step state keyed by stream index as the
events arrive, same as handling any other incremental-JSON streaming API.

## What it looks like now

Tool calls appear and resolve live (`top_intersections` → result →
`is_on_high_injury_network` → result), then the final answer streams in
as text chunks — all over one SSE connection, verified against both local
dev and the live Vercel deployment.

## Next up

Two things got asked for right after this: expanding past the Mission
neighborhood, and making every part of the project (data, tools, chat)
discoverable from the UI with real documentation. Both are real product
decisions, not just more code — addressed in conversation before building
further, logged here once there's something built to show for them.
