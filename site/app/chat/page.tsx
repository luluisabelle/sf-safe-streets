"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { LocationHover } from "@/components/LocationHover";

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
  "What's the most dangerous intersection for cyclists in the Castro?",
];

interface LocationCoords {
  lat: number;
  lon: number;
}

type LocationAnnotation = { kind: "board"; intersectionId: number } | { kind: "hover"; lat: number; lon: number };

// Builds one map of location-name (uppercase, matching how both tools
// normalize location strings) -> how to annotate it, from every tool call
// in this message's log. Board links take priority over hover previews
// when both exist for the same intersection -- clicking through to the
// actual reports is more useful than a static satellite thumbnail.
// Deliberately NOT asking the model to write these links itself: tested
// that directly, and a small/fast model reliably botches markdown link
// syntax around a dynamic path (trailing punctuation, or not closing the
// parenthesis at all) often enough that no amount of prompt wording fixed
// it. Code builds the link; the model never touches the URL.
function annotationsFromToolLog(toolLog: ToolLogEntry[] | undefined): Record<string, LocationAnnotation> {
  const map: Record<string, LocationAnnotation> = {};
  for (const entry of toolLog ?? []) {
    if (entry.name === "top_intersections") {
      const result = entry.result as { locations?: { location: string; lat: number | null; lon: number | null }[] };
      for (const loc of result?.locations ?? []) {
        if (loc.lat != null && loc.lon != null) {
          map[loc.location.toUpperCase()] ??= { kind: "hover", lat: loc.lat, lon: loc.lon };
        }
      }
    } else if (entry.name === "get_community_reports") {
      const result = entry.result as { matches?: { location_text: string; intersection_id: number }[] };
      for (const m of result?.matches ?? []) {
        map[m.location_text.toUpperCase()] = { kind: "board", intersectionId: m.intersection_id };
      }
    }
  }
  return map;
}

// Rewrites known location-name substrings into markdown links -- either a
// real /board/<id> link (clickable straight to the bulletin board) or a
// `#location:` fragment href intercepted below to render a hoverable
// satellite preview instead of an actual <a>. Deliberately NOT a custom
// `location:` protocol for the hover case -- react-markdown sanitizes link
// URLs by default (defaultUrlTransform) and silently strips any protocol
// outside http(s)/irc(s)/mailto/xmpp, which quietly broke this the first
// time. A `#`-prefixed fragment has no protocol at all, so it always
// passes through unmodified. Case-insensitive match (the model doesn't
// always echo a tool's exact-case location string back), longest names
// first so one name that's a substring of another doesn't steal a partial
// match.
function linkifyLocations(text: string, annotations: Record<string, LocationAnnotation>): string {
  const names = Object.keys(annotations).sort((a, b) => b.length - a.length);
  if (names.length === 0) return text;

  const escaped = names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  // Defense in depth: if the model tried to link a known name itself
  // despite being told not to, unwrap it back to plain text first so the
  // match below produces exactly one clean link instead of a nested one.
  const unwrapped = text.replace(new RegExp(`\\[(${escaped})\\]\\([^)]*\\)`, "gi"), "$1");

  const pattern = new RegExp(escaped, "gi");
  return unwrapped.replace(pattern, (match) => {
    const a = annotations[match.toUpperCase()];
    if (!a) return match;
    const href = a.kind === "board" ? `/board/${a.intersectionId}` : `#location:${encodeURIComponent(match)}`;
    return `[${match}](${href})`;
  });
}

function AssistantMessage({ text, toolLog }: { text: string; toolLog: ToolLogEntry[] | undefined }) {
  const annotations = annotationsFromToolLog(toolLog);
  return (
    <div className="prose prose-sm prose-neutral dark:prose-invert max-w-none text-[0.9375rem] leading-normal prose-p:my-2 prose-ul:my-2 prose-ol:my-2 prose-li:my-0.5 prose-table:my-3">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => {
            if (href?.startsWith("#location:")) {
              const name = decodeURIComponent(href.slice("#location:".length));
              const a = annotations[name.toUpperCase()];
              return a?.kind === "hover" ? (
                <LocationHover name={name} lat={a.lat} lon={a.lon}>
                  {children}
                </LocationHover>
              ) : (
                <>{children}</>
              );
            }
            return (
              <a href={href} className="underline underline-offset-2">
                {children}
              </a>
            );
          },
        }}
      >
        {linkifyLocations(text, annotations)}
      </ReactMarkdown>
    </div>
  );
}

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

  const chatting = messages.length > 0;

  return (
    <div className={`page flex flex-col ${chatting ? "!pt-8 !pb-12" : ""}`}>
      {/* Once a conversation starts, the intro shrinks to leave room for it */}
      <h1 className={chatting ? "heading" : "title"}>Ask about San&nbsp;Francisco street crashes</h1>
      <p
        className={`max-w-3xl opacity-80 ${chatting ? "mt-2 text-xs leading-normal" : "mt-5 leading-relaxed"}`}
      >
        Covers any SF neighborhood, 2021 onward, for pedestrian, bicycle, or vehicle-vs-vehicle
        crashes. Every number in an answer comes from a real tool call against DataSF — shown
        below each reply, and hover an intersection name mentioned in a reply for a satellite
        view. See the{" "}
        <a href="/data" className="underline underline-offset-2">
          data
        </a>
        ,{" "}
        <a href="/tools" className="underline underline-offset-2">
          tools
        </a>
        , and{" "}
        <a href="/journal" className="underline underline-offset-2">
          build journal
        </a>{" "}
        pages for how this works. Running on Gemini for now, not Claude (see the journal for why).
      </p>

      <div className="mt-6 flex max-w-3xl flex-col gap-4">
        {messages.map((m, i) => (
          <div key={i} className={m.role === "user" ? "border-t border-foreground pt-3 font-semibold" : ""}>
            <div className="text-xs font-normal opacity-70">{m.role === "user" ? "You" : "Assistant"}</div>
            {m.role === "assistant" ? (
              <div className="-mt-1">
                <AssistantMessage text={m.text} toolLog={m.toolLog} />
                {loading && i === messages.length - 1 && <span className="animate-pulse">▍</span>}
              </div>
            ) : (
              <div className="leading-snug whitespace-pre-wrap">{m.text}</div>
            )}
            {m.toolLog && m.toolLog.length > 0 && (
              <details className="mt-2 text-xs" open={loading && i === messages.length - 1}>
                <summary className="cursor-pointer text-foreground/70 hover:text-accent">
                  {m.toolLog.length} tool call{m.toolLog.length > 1 ? "s" : ""}
                </summary>
                <div className="mt-2 space-y-2 overflow-x-auto bg-wash p-4 font-mono text-xs">
                  {m.toolLog.map((t, j) => (
                    <div key={j}>
                      <div>
                        {t.name}
                        {t.pending ? " (running…)" : `(${JSON.stringify(t.args)})`}
                      </div>
                      {!t.pending && <div className="mt-1 break-words text-foreground/70">→ {JSON.stringify(t.result)}</div>}
                    </div>
                  ))}
                </div>
              </details>
            )}
          </div>
        ))}
        {error && <div role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</div>}
      </div>

      <form
        className="mt-6 flex max-w-3xl"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a question…"
          aria-label="Ask a question"
          className="min-w-0 flex-1 field !py-3 focus-visible:z-10"
        />
        <button
          type="submit"
          disabled={loading}
          className="btn !px-8"
        >
          Ask
        </button>
      </form>

      {!chatting && (
        <div className="rows mt-8 max-w-3xl border-b border-line">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              onClick={() => send(s)}
              className="block w-full cursor-pointer !py-3.5 text-left leading-snug font-medium hover:text-accent"
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
