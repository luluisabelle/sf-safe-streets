"use client";

import { useState } from "react";

interface ToolLogEntry {
  name: string;
  args: Record<string, unknown>;
  result: unknown;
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
    setMessages((m) => [...m, { role: "user", text }]);
    setInput("");
    setLoading(true);

    try {
      const resp = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, previousInteractionId }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error ?? "Something went wrong.");
      setPreviousInteractionId(data.interactionId);
      setMessages((m) => [...m, { role: "assistant", text: data.outputText, toolLog: data.toolLog }]);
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
            <div className="mt-1 whitespace-pre-wrap">{m.text}</div>
            {m.toolLog && m.toolLog.length > 0 && (
              <details className="mt-2 text-sm opacity-70">
                <summary className="cursor-pointer">
                  {m.toolLog.length} tool call{m.toolLog.length > 1 ? "s" : ""}
                </summary>
                <div className="mt-2 space-y-2 overflow-x-auto rounded-md bg-black/5 p-3 font-mono text-xs dark:bg-white/5">
                  {m.toolLog.map((t, j) => (
                    <div key={j}>
                      <div className="opacity-80">
                        {t.name}({JSON.stringify(t.args)})
                      </div>
                      <div className="opacity-60">→ {JSON.stringify(t.result)}</div>
                    </div>
                  ))}
                </div>
              </details>
            )}
          </div>
        ))}
        {loading && <div className="text-sm opacity-60">Thinking…</div>}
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
