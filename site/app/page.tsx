import Link from "next/link";

export default function Home() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">
        SF Safe Streets
      </h1>
      <p className="mt-4 text-lg opacity-80">
        A tool for pedestrian-safety advocacy volunteers in San Francisco:
        find the most dangerous streets and intersections in a neighborhood,
        check them against the city&apos;s official High Injury Network, and
        draft a source-linked, data-backed message to a district supervisor
        or SFMTA — in minutes instead of hours.
      </p>

      <div className="mt-8 flex gap-4 text-sm">
        <Link
          href="/journal"
          className="rounded-md bg-foreground px-4 py-2 font-medium text-background"
        >
          Read the build journal
        </Link>
        <a
          href="https://github.com/luluisabelle/sf-safe-streets"
          className="rounded-md border border-black/10 px-4 py-2 font-medium dark:border-white/20"
        >
          View source
        </a>
      </div>

      <section className="mt-16">
        <h2 className="text-xl font-semibold">Why this exists</h2>
        <p className="mt-3 opacity-80">
          Today, a volunteer who wants to make the case for a safer
          intersection has to manually pull crash data from several city
          datasets, cross-check it against official safety corridors, and
          write it up by hand. That&apos;s hours of work with no guarantee the
          numbers are even right. The goal here is to get that down to
          minutes — with every number traceable back to source data.
        </p>
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-semibold">Design principles</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 opacity-80">
          <li>
            <strong>Claude reasons and writes; code does the math.</strong>{" "}
            Tools return computed results — the model never counts or
            aggregates rows itself.
          </li>
          <li>
            <strong>Every number traces to source data.</strong> A drafted
            letter with an unverifiable number is worse than no letter.
          </li>
          <li>
            <strong>Human in the loop.</strong> Claude drafts, a person
            reviews and sends. Nothing auto-sends.
          </li>
          <li>
            <strong>Caveats are surfaced, not hidden</strong> — the High
            Injury Network only reflects severe/fatal injuries, near misses
            aren&apos;t in any official dataset, and some crash records are
            missing coordinates.
          </li>
          <li>
            <strong>Start narrow.</strong> One neighborhood, pedestrian
            crashes only, before expanding.
          </li>
          <li>
            <strong>Every flagged location answers two questions, not one.</strong>{" "}
            Not just &ldquo;this has a lot of crashes,&rdquo; but why (computed
            from contributing-factor fields in the data — collision type,
            lighting, movement preceding collision) and what&apos;s plausible
            to do about it (selected from a curated table of standard Vision
            Zero / NACTO countermeasures matched to those factors — never
            invented, always framed as a suggestion for an engineer to
            evaluate).
          </li>
        </ul>
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-semibold">Data sources</h2>
        <p className="mt-3 opacity-80">
          All crash and safety-corridor data comes from{" "}
          <a
            href="https://data.sfgov.org"
            className="underline underline-offset-2"
          >
            DataSF
          </a>{" "}
          via the Socrata API — traffic crashes, parties and victims
          involved, fatality records, the High Injury Network, and SFMTA
          Projects (to check whether a safety fix has already been built or
          planned at a location).
        </p>
      </section>
    </div>
  );
}
