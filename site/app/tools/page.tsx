import { TOOL_DECLARATIONS } from "@/lib/geminiChat";

export const metadata = {
  title: "Tools · SF Safe Streets",
};

export default function ToolsPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-2xl font-semibold">Available tools</h1>
      <p className="mt-2 opacity-70">
        This is the exact tool schema the chat model is given — rendered straight from{" "}
        <code className="rounded bg-black/5 px-1 py-0.5 text-sm dark:bg-white/10">
          lib/geminiChat.ts
        </code>
        , not a hand-written description that could drift out of sync. A core design principle of
        this project: the model never counts, sums, or ranks anything itself — every one of these
        functions does real computation and returns an already-aggregated result.
      </p>

      <div className="mt-8 space-y-6">
        {TOOL_DECLARATIONS.map((tool) => (
          <div key={tool.name} className="rounded-md border border-black/10 p-4 dark:border-white/20">
            <div className="font-mono font-medium">{tool.name}</div>
            <p className="mt-2 text-sm opacity-80">{tool.description}</p>
            <div className="mt-3 overflow-x-auto rounded-md bg-black/5 p-3 font-mono text-xs dark:bg-white/5">
              {Object.entries(tool.parameters.properties).map(([name, schema]) => (
                <div key={name} className="py-0.5">
                  <span className="opacity-90">{name}</span>
                  {tool.parameters.required?.includes(name) ? (
                    <span className="opacity-50"> (required)</span>
                  ) : (
                    <span className="opacity-50"> (optional)</span>
                  )}
                  <span className="opacity-60"> — {(schema as { description?: string }).description}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <p className="mt-10 text-sm opacity-60">
        See the{" "}
        <a href="/data" className="underline underline-offset-2">
          data page
        </a>{" "}
        for what these tools pull from and what they can't answer yet, or{" "}
        <a
          href="https://github.com/luluisabelle/sf-safe-streets/blob/main/tools/crash_tools.py"
          className="underline underline-offset-2"
        >
          the Python source
        </a>{" "}
        for the full implementation.
      </p>
    </div>
  );
}
