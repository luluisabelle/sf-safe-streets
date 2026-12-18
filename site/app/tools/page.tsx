import { TOOL_DECLARATIONS } from "@/lib/geminiChat";

export const metadata = {
  title: "Tools · SaFer Streets",
};

export default function ToolsPage() {
  return (
    <div className="page">
      <h1 className="title">Available tools</h1>
      <p className="mt-6 max-w-2xl text-lg leading-relaxed opacity-80">
        This is the exact tool schema the chat model is given — rendered straight from{" "}
        <code className="bg-wash px-1 py-0.5 text-sm">lib/geminiChat.ts</code>, not a hand-written
        description that could drift out of sync. A core design principle of this project: the model
        never counts, sums, or ranks anything itself — every one of these functions does real
        computation and returns an already-aggregated result.
      </p>

      <div className="rows mt-14 border-t-2 border-foreground pt-5">
        {TOOL_DECLARATIONS.map((tool) => (
          <div key={tool.name} className="grid gap-x-12 gap-y-3 md:grid-cols-[14rem_minmax(0,1fr)]">
            <div className="font-mono text-sm font-medium break-words">{tool.name}</div>
            <div className="min-w-0">
              <p className="leading-relaxed opacity-80">{tool.description}</p>
              <div className="mt-3 overflow-x-auto bg-wash p-4 font-mono text-xs">
                {Object.entries(tool.parameters.properties).map(([name, schema]) => (
                  <div key={name} className="py-1 pl-4 -indent-4">
                    <span className="font-medium">{name}</span>
                    {tool.parameters.required?.includes(name) ? (
                      <span className="text-foreground/70"> (required)</span>
                    ) : (
                      <span className="text-foreground/70"> (optional)</span>
                    )}
                    <span className="text-foreground/70">
                      {" "}
                      — {(schema as { description?: string }).description}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      <p className="mt-8 max-w-2xl text-sm opacity-70">
        <code className="bg-wash px-1 py-0.5">get_community_reports</code> above is the one tool
        that queries the{" "}
        <a href="/board" className="underline underline-offset-2">
          bulletin board
        </a>{" "}
        instead of DataSF — self-reported neighbor activity, kept strictly separate from official
        crash counts in every answer. It's also the one tool here with no Python equivalent: it
        reads straight from the site&apos;s own Postgres database, which the Python research/eval
        side deliberately never touches (see the build journal).
      </p>

      <section className="section">
        <h2 className="heading">Bulletin board API</h2>
        <div>
          <p className="max-w-2xl leading-relaxed opacity-80">
            Not chat tools — these are the plain REST routes the{" "}
            <a href="/board" className="underline underline-offset-2">
              bulletin board
            </a>{" "}
            itself uses. Listed here by hand rather than rendered from a schema, since REST routes
            don&apos;t carry one the way the chat tools above do.
          </p>
          <div className="rows mt-8 font-mono text-sm">
            <div>
              <div className="font-medium">POST /api/reports</div>
              <p className="mt-1.5 max-w-2xl font-sans text-base opacity-80">
                Create a report. Finds-or-creates the intersection by normalized location text, then
                attaches the report to it.
              </p>
            </div>
            <div>
              <div className="font-medium">GET / POST /api/intersections/[id]</div>
              <p className="mt-1.5 max-w-2xl font-sans text-base opacity-80">
                Fetch one intersection&apos;s details, or (sub-route){" "}
                <code>/api/intersections/[id]/experiences</code> to add a quick experience under it.
              </p>
            </div>
            <div>
              <div className="font-medium">POST /api/intersections/[id]/letter</div>
              <p className="mt-1.5 max-w-2xl font-sans text-base opacity-80">
                Drafts a letter reconciling official DataSF stats for that intersection with every
                report and experience posted there — the one place that reconciliation exists
                today.
              </p>
            </div>
            <div>
              <div className="font-medium">GET /api/intersections?q=...</div>
              <p className="mt-1.5 max-w-2xl font-sans text-base opacity-80">
                Powers the intersection autocomplete on the report form, sourced from DataSF&apos;s
                own crash records (not a third-party geocoder).
              </p>
            </div>
            <div>
              <div className="font-medium">POST /api/feedback</div>
              <p className="mt-1.5 max-w-2xl font-sans text-base opacity-80">
                Sends whatever&apos;s submitted on the{" "}
                <a href="/feedback" className="underline underline-offset-2">
                  feedback page
                </a>{" "}
                as an email — nothing is stored.
              </p>
            </div>
          </div>
        </div>
      </section>

      <p className="mt-16 max-w-2xl text-sm opacity-70">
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
