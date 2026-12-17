"use client";

import { useState } from "react";

interface ToolLogEntry {
  name: string;
  args: Record<string, unknown>;
  result: unknown;
  pending?: boolean;
}

interface Message {
  role: "user" | "assistant";
  text: string;
  toolLog?: ToolLogEntry[];
}

const SUGGESTIONS = [
  "What are the top 3 most dangerous intersections for pedestrians in the Mission over the last 5 years?",
  "Is the most dangerous one on the High Injury Network?",
  "What are the most dangerous intersections in Bayview?",
];

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previousInteractionId, setPreviousInteractionId] = useState<string | undefined>(undefined);

  async function send(text: string) {
    if (!text.trim() || loading) return;
    setError(null);
    setMessages((m) => [...m, { role: "user", text }, { role: "assistant", text: "", toolLog: [] }]);
    setInput("");
    setLoading(true);

    // The assistant message we just pushed is always the last one -- update
    // it in place as SSE events arrive, instead of waiting for the full reply.
    const updateLast = (fn: (m: Message) => Message) =>
      setMessages((prev) => {
        const next = [...prev];
        next[next.length - 1] = fn(next[next.length - 1]);
        return next;
      });

    try {
      const resp = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, previousInteractionId }),
      });
      if (!resp.ok || !resp.body) {
        const data = await resp.json().catch(() => ({}));
        throw new Error(data.error ?? `Request failed (${resp.status})`);
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      // eslint-disable-next-line no-constant-condition
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let sep: number;
        while ((sep = buffer.indexOf("\n\n")) !== -1) {
          const chunk = buffer.slice(0, sep);
          buffer = buffer.slice(sep + 2);
          const line = chunk.split("\n").find((l) => l.startsWith("data: "));
          if (!line) continue;
          const event = JSON.parse(line.slice("data: ".length));

          if (event.type === "text") {
            updateLast((m) => ({ ...m, text: m.text + event.text }));
          } else if (event.type === "tool_start") {
            updateLast((m) => ({ ...m, toolLog: [...(m.toolLog ?? []), { name: event.name, args: {}, result: undefined, pending: true }] }));
          } else if (event.type === "tool_result") {
            updateLast((m) => ({
              ...m,
              toolLog: (m.toolLog ?? []).map((t, i, arr) =>
                i === arr.length - 1 && t.pending ? { name: event.name, args: event.args, result: event.result } : t
              ),
            }));
          } else if (event.type === "done") {
            setPreviousInteractionId(event.interactionId);
          } else if (event.type === "error") {
            throw new Error(event.message);
          }
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col px-6 py-12">
      <h1 className="text-2xl font-semibold">Ask about pedestrian crashes in the Mission</h1>
      <p className="mt-2 opacity-70">
        Scoped to the Mission, pedestrian crashes only, 2021 onward. Every number in an answer
        comes from a real tool call against DataSF — shown below each reply. Running on Gemini
        for now (see the{" "}
        <a href="/journal" className="underline underline-offset-2">
          build journal
        </a>{" "}
        for why).
      </p>

      {messages.length === 0 && (
        <div className="mt-8 flex flex-wrap gap-2">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              onClick={() => send(s)}
              className="rounded-full border border-black/10 px-3 py-1.5 text-sm opacity-80 hover:opacity-100 dark:border-white/20"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      <div className="mt-8 flex flex-col gap-6">
        {messages.map((m, i) => (
          <div key={i} className={m.role === "user" ? "font-medium" : ""}>
            <div className="text-sm opacity-60">{m.role === "user" ? "You" : "Assistant"}</div>
            <div className="mt-1 whitespace-pre-wrap">
              {m.text}
              {m.role === "assistant" && loading && i === messages.length - 1 && (
                <span className="animate-pulse">▍</span>
              )}
            </div>
            {m.toolLog && m.toolLog.length > 0 && (
              <details className="mt-2 text-sm opacity-70" open={loading && i === messages.length - 1}>
                <summary className="cursor-pointer">
                  {m.toolLog.length} tool call{m.toolLog.length > 1 ? "s" : ""}
                </summary>
                <div className="mt-2 space-y-2 overflow-x-auto rounded-md bg-black/5 p-3 font-mono text-xs dark:bg-white/5">
                  {m.toolLog.map((t, j) => (
                    <div key={j}>
                      <div className="opacity-80">
                        {t.name}
                        {t.pending ? " (running…)" : `(${JSON.stringify(t.args)})`}
                      </div>
                      {!t.pending && <div className="opacity-60">→ {JSON.stringify(t.result)}</div>}
                    </div>
                  ))}
                </div>
              </details>
            )}
          </div>
        ))}
        {error && <div className="text-sm text-red-600 dark:text-red-400">{error}</div>}
      </div>

      <form
        className="mt-8 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a question…"
          className="flex-1 rounded-md border border-black/10 bg-transparent px-3 py-2 dark:border-white/20"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-md bg-foreground px-4 py-2 font-medium text-background disabled:opacity-50"
        >
          Ask
        </button>
      </form>
    </div>
  );
}
