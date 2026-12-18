import Link from "next/link";
import { GoldenGatePoster } from "@/components/GoldenGateMark";
import { Wordmark } from "@/components/Wordmark";

export default function Home() {
  return (
    <>
      {/* Poster hero: the wordmark is sized to fill the column exactly (it sets about
          6.3em wide), and the bridge deck runs off both sides of the block */}
      <div className="overflow-hidden bg-bridge text-white">
        <div className="mx-auto max-w-5xl px-6 pt-8">
          <h1 className="-ml-[0.03em] text-[min(9.7rem,calc((100vw-3rem)/6.29))] leading-none font-semibold tracking-[-0.045em] whitespace-nowrap">
            <Wordmark plain />
          </h1>
          <GoldenGatePoster className="mt-6 w-full" />
        </div>
      </div>

      <div className="page">
        <p className="max-w-4xl text-xl leading-snug font-medium tracking-tight md:text-2xl md:leading-snug">
          A tool for pedestrian-safety advocacy volunteers in San Francisco: find the most dangerous
          streets and intersections in any SF neighborhood, check them against the city&apos;s
          official High Injury Network, and draft a source-linked, data-backed message to a district
          supervisor or SFMTA — in minutes instead of hours. Covers pedestrian, bicycle, and
          vehicle-vs-vehicle crashes.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/chat" className="btn">
            Try the chat tool
          </Link>
          <Link href="/board" className="btn btn-quiet">
            Visit the bulletin board
          </Link>
          <Link href="/journal" className="btn btn-quiet">
            Read the build journal
          </Link>
          <a href="https://github.com/luluisabelle/sf-safe-streets" className="btn btn-quiet">
            View source
          </a>
        </div>

        <section className="section">
          <h2 className="heading">Why this exists</h2>
          <p className="max-w-2xl leading-relaxed">
            Today, a volunteer who wants to make the case for a safer intersection has to manually
            pull crash data from several city datasets, cross-check it against official safety
            corridors, and write it up by hand. That&apos;s hours of work with no guarantee the
            numbers are even right. The goal here is to get that down to minutes — with every number
            traceable back to source data.
          </p>
        </section>

        <section className="section">
          <h2 className="heading">Design principles</h2>
          <ul className="rows leading-relaxed md:*:pr-8">
            <li>
              <strong>Claude reasons and writes; code does the math.</strong> Tools return computed
              results — the model never counts or aggregates rows itself.
            </li>
            <li>
              <strong>Every number traces to source data.</strong> A drafted letter with an
              unverifiable number is worse than no letter.
            </li>
            <li>
              <strong>Human in the loop.</strong> Claude drafts, a person reviews and sends. Nothing
              auto-sends.
            </li>
            <li>
              <strong>Caveats are surfaced, not hidden</strong> — the High Injury Network only
              reflects severe/fatal injuries, near misses aren&apos;t in any official dataset, and
              some crash records are missing coordinates.
            </li>
            <li>
              <strong>Start narrow, expand deliberately.</strong> Began with one neighborhood and
              pedestrian crashes only; now covers all 41 SF neighborhoods and
              pedestrian/bicycle/vehicle modes, widened only once the narrow version actually
              worked.
            </li>
            <li>
              <strong>
                Limitations are written down, not hidden — including this project&apos;s own.
              </strong>{" "}
              The chat tool answers &ldquo;where and how much&rdquo; today (crash counts, rankings,
              High Injury Network status). &ldquo;Why is this intersection dangerous&rdquo; and
              &ldquo;what could help at this specific spot&rdquo; aren&apos;t computed per location
              yet — the{" "}
              <Link href="/countermeasures" className="underline underline-offset-2">
                countermeasures page
              </Link>{" "}
              is general FHWA/NACTO/SFMTA reference material for that conversation, and says plainly
              that it isn&apos;t a per-intersection diagnosis.
            </li>
          </ul>
        </section>

        <section className="section">
          <h2 className="heading">Explore the project</h2>
          <ul className="rows leading-relaxed md:*:pr-8">
            <li className="grid gap-x-6 gap-y-1 sm:grid-cols-[10rem_minmax(0,1fr)]">
              <Link href="/board" className="justify-self-start font-medium underline underline-offset-4 hover:text-accent">
                Bulletin board
              </Link>
              <span>
                Neighbors report dangerous intersections, add experiences, and draft letters that
                reconcile official data with what&apos;s self-reported.
              </span>
            </li>
            <li className="grid gap-x-6 gap-y-1 sm:grid-cols-[10rem_minmax(0,1fr)]">
              <Link href="/data" className="justify-self-start font-medium underline underline-offset-4 hover:text-accent">
                Data sources
              </Link>
              <span>
                Every dataset used, what it&apos;s for, and its caveats.
              </span>
            </li>
            <li className="grid gap-x-6 gap-y-1 sm:grid-cols-[10rem_minmax(0,1fr)]">
              <Link href="/tools" className="justify-self-start font-medium underline underline-offset-4 hover:text-accent">
                Tools
              </Link>
              <span>
                The exact tool schema the chat model is given, rendered from source.
              </span>
            </li>
            <li className="grid gap-x-6 gap-y-1 sm:grid-cols-[10rem_minmax(0,1fr)]">
              <Link href="/countermeasures" className="justify-self-start font-medium underline underline-offset-4 hover:text-accent">
                Countermeasures
              </Link>
              <span>
                Standard pedestrian-safety treatments, sourced to FHWA, NACTO, and SFMTA.
              </span>
            </li>
            <li className="grid gap-x-6 gap-y-1 sm:grid-cols-[10rem_minmax(0,1fr)]">
              <Link href="/feedback" className="justify-self-start font-medium underline underline-offset-4 hover:text-accent">
                Feedback
              </Link>
              <span>
                Send a note straight to my inbox about anything on this site.
              </span>
            </li>
          </ul>
        </section>
      </div>
    </>
  );
}
