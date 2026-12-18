import Link from "next/link";
import { GoldenGateMark } from "@/components/GoldenGateMark";
import { Wordmark } from "@/components/Wordmark";

export default function Home() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <GoldenGateMark className="h-20 w-full text-accent md:h-28" />

      <h1 className="mt-6 text-3xl font-semibold tracking-tight">
        <Wordmark />
      </h1>
      <p className="mt-4 text-lg opacity-80">
        A tool for pedestrian-safety advocacy volunteers in San Francisco: find the most dangerous
        streets and intersections in any SF neighborhood, check them against the city&apos;s
        official High Injury Network, and draft a source-linked, data-backed message to a district
        supervisor or SFMTA — in minutes instead of hours. Covers pedestrian, bicycle, and
        vehicle-vs-vehicle crashes.
      </p>

      <div className="mt-8 flex flex-wrap gap-4 text-sm">
        <Link
          href="/chat"
          className="rounded-md bg-foreground px-4 py-2 font-medium text-background"
        >
          Try the chat tool
        </Link>
        <Link
          href="/board"
          className="rounded-md border border-black/10 px-4 py-2 font-medium dark:border-white/20"
        >
          Visit the bulletin board
        </Link>
        <Link
          href="/journal"
          className="rounded-md border border-black/10 px-4 py-2 font-medium dark:border-white/20"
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
            <strong>Start narrow, expand deliberately.</strong> Began with one
            neighborhood and pedestrian crashes only; now covers all 41 SF
            neighborhoods and pedestrian/bicycle/vehicle modes, widened only
            once the narrow version actually worked.
          </li>
          <li>
            <strong>Limitations are written down, not hidden — including this project&apos;s own.</strong>{" "}
            The chat tool answers &ldquo;where and how much&rdquo; today (crash counts,
            rankings, High Injury Network status). &ldquo;Why is this intersection
            dangerous&rdquo; and &ldquo;what could help at this specific spot&rdquo; aren&apos;t
            computed per location yet — the{" "}
            <Link href="/countermeasures" className="underline underline-offset-2">
              countermeasures page
            </Link>{" "}
            is general FHWA/NACTO/SFMTA reference material for that conversation, and says
            plainly that it isn&apos;t a per-intersection diagnosis.
          </li>
        </ul>
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-semibold">Explore the project</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 opacity-80">
          <li>
            <Link href="/board" className="underline underline-offset-2">
              Bulletin board
            </Link>{" "}
            — neighbors report dangerous intersections, add experiences, and draft letters that
            reconcile official data with what&apos;s self-reported.
          </li>
          <li>
            <Link href="/data" className="underline underline-offset-2">
              Data sources
            </Link>{" "}
            — every dataset used, what it&apos;s for, and its caveats.
          </li>
          <li>
            <Link href="/tools" className="underline underline-offset-2">
              Tools
            </Link>{" "}
            — the exact tool schema the chat model is given, rendered from source.
          </li>
          <li>
            <Link href="/countermeasures" className="underline underline-offset-2">
              Countermeasures
            </Link>{" "}
            — standard pedestrian-safety treatments, sourced to FHWA, NACTO, and SFMTA.
          </li>
          <li>
            <Link href="/feedback" className="underline underline-offset-2">
              Feedback
            </Link>{" "}
            — send a note straight to my inbox about anything on this site.
          </li>
        </ul>
      </section>
    </div>
  );
}
