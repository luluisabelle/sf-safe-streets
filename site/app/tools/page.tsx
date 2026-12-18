import { TOOL_DECLARATIONS } from "@/lib/geminiChat";

export const metadata = {
  title: "Tools · SaFer Streets",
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

      <p className="mt-6 text-sm opacity-60">
        <code className="rounded bg-black/5 px-1 py-0.5 dark:bg-white/10">get_community_reports</code>{" "}
        above is the one tool that queries the{" "}
        <a href="/board" className="underline underline-offset-2">
          bulletin board
        </a>{" "}
        instead of DataSF -- self-reported neighbor activity, kept strictly separate from
        official crash counts in every answer. It's also the one tool here with no Python
        equivalent: it reads straight from the site&apos;s own Postgres database, which the
        Python research/eval side deliberately never touches (see the build journal).
      </p>

      <h2 className="mt-10 text-lg font-semibold">Bulletin board API</h2>
      <p className="mt-2 opacity-70">
        Not chat tools -- these are the plain REST routes the{" "}
        <a href="/board" className="underline underline-offset-2">
          bulletin board
        </a>{" "}
        itself uses. Listed here by hand rather than rendered from a schema, since REST routes
        don&apos;t carry one the way the chat tools above do.
      </p>
      <div className="mt-4 space-y-3 font-mono text-xs">
        <div className="rounded-md border border-black/10 p-3 dark:border-white/20">
          <div className="font-medium">POST /api/reports</div>
          <p className="mt-1 font-sans opacity-70">
            Create a report. Finds-or-creates the intersection by normalized location text, then
            attaches the report to it.
          </p>
        </div>
        <div className="rounded-md border border-black/10 p-3 dark:border-white/20">
          <div className="font-medium">GET / POST /api/intersections/[id]</div>
          <p className="mt-1 font-sans opacity-70">
            Fetch one intersection&apos;s details, or (sub-route){" "}
            <code>/api/intersections/[id]/experiences</code> to add a quick experience under it.
          </p>
        </div>
        <div className="rounded-md border border-black/10 p-3 dark:border-white/20">
          <div className="font-medium">POST /api/intersections/[id]/letter</div>
          <p className="mt-1 font-sans opacity-70">
            Drafts a letter reconciling official DataSF stats for that intersection with every
            report and experience posted there -- the one place that reconciliation exists today.
          </p>
        </div>
        <div className="rounded-md border border-black/10 p-3 dark:border-white/20">
          <div className="font-medium">GET /api/intersections?q=...</div>
          <p className="mt-1 font-sans opacity-70">
            Powers the intersection autocomplete on the report form, sourced from DataSF&apos;s own
            crash records (not a third-party geocoder).
          </p>
        </div>
        <div className="rounded-md border border-black/10 p-3 dark:border-white/20">
          <div className="font-medium">POST /api/feedback</div>
          <p className="mt-1 font-sans opacity-70">
            Sends whatever&apos;s submitted on the{" "}
            <a href="/feedback" className="underline underline-offset-2">
              feedback page
            </a>{" "}
            as an email -- nothing is stored.
          </p>
        </div>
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
