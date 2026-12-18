import Link from "next/link";
import { GoldenGateMark } from "@/components/GoldenGateMark";
import { Wordmark } from "@/components/Wordmark";

export default function Home() {
  return (
    <>
      {/* Poster hero: the viewBox is cropped so the bridge deck sits on the block's bottom edge */}
      <div className="overflow-hidden bg-bridge text-white">
        <div className="mx-auto max-w-5xl px-6 pt-12 md:pt-16">
          <h1 className="text-[clamp(2.75rem,11vw,7.5rem)] leading-none font-semibold tracking-[-0.045em]">
            <Wordmark plain />
          </h1>
          <div className="mt-8 aspect-[200/63] overflow-hidden">
            <GoldenGateMark className="w-full" />
          </div>
        </div>
      </div>

      <div className="page">
        <p className="max-w-3xl text-xl leading-relaxed">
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
          <ul className="rows max-w-2xl leading-relaxed">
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
          <ul className="rows max-w-2xl leading-relaxed">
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
    </>
  );
}
