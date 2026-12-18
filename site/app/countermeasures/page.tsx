export const metadata = {
  title: "What could actually help · SaFer Streets",
};

const ENTRIES = [
  {
    pattern: "Vehicles not yielding to pedestrians at crosswalks, or turning-vehicle conflicts",
    seenAs: `"Driver or bicyclist to yield right-of-way at crosswalks" in the crash data`,
    treatments: [
      "Leading Pedestrian Interval (LPI) — gives people a few seconds' head start into the crosswalk before the parallel traffic signal turns green",
      "Daylighting — removing parking near the corner so drivers and pedestrians can actually see each other",
      "Protected left-turn signal phasing",
    ],
    sources: ["fhwa", "sfmta"],
  },
  {
    pattern: "Speeding / unsafe speed for conditions",
    seenAs: `"Unsafe speed for prevailing conditions" in the crash data`,
    treatments: [
      "Road diet — reducing the number of travel lanes (e.g. 4 lanes to 3 with a center turn lane)",
      "Speed humps or speed tables",
      "Narrower travel lanes, which naturally slow traffic",
    ],
    sources: ["fhwa", "nacto"],
  },
  {
    pattern: "Crossing outside a marked crosswalk ('jaywalking')",
    seenAs: `"Crossing between controlled intersections" in the crash data`,
    treatments: [
      "Add a marked crosswalk or a Pedestrian Hybrid Beacon where people are already crossing, instead of relying on signage to redirect behavior that won't change",
      "Pedestrian refuge islands on long or wide crossings",
    ],
    sources: ["fhwa"],
  },
  {
    pattern: "Poor visibility / dark conditions",
    seenAs: `"Dark - Street Lights" or "Dark - No Street Lights" in the crash data`,
    treatments: [
      "Improved street lighting",
      "High-visibility ('continental') crosswalk markings",
      "Daylighting intersections to improve sightlines",
    ],
    sources: ["nacto", "sfmta"],
  },
  {
    pattern: "Signal violations (driver or pedestrian)",
    seenAs: `"Red signal - pedestrian responsibilities" or "...driver or bicyclist responsibilities" in the crash data`,
    treatments: [
      "Signal retiming — longer walk times, better-calibrated signal cycles",
      "Advanced limit lines (stop lines set back from the crosswalk)",
      "No-turn-on-red restrictions at high-conflict intersections",
    ],
    sources: ["sfmta"],
  },
  {
    pattern: "Wide or high-speed crossings generally",
    seenAs: "a pattern across multiple crashes at a location, not a single crash factor",
    treatments: [
      "Curb extensions / bulb-outs — shorten the crossing distance and slow turning vehicles",
      "Pedestrian refuge islands",
    ],
    sources: ["fhwa", "nacto"],
  },
];

const SOURCES: Record<string, { name: string; url: string }> = {
  fhwa: {
    name: "FHWA Proven Safety Countermeasures",
    url: "https://highways.dot.gov/safety/proven-safety-countermeasures",
  },
  nacto: {
    name: "NACTO Urban Street Design Guide",
    url: "https://nacto.org/publication/urban-street-design-guide/",
  },
  sfmta: {
    name: "SFMTA Vision Zero Quick-Build Toolkit",
    url: "https://www.sfmta.com/vision-zero-quick-build-program",
  },
};

export default function CountermeasuresPage() {
  return (
    <div className="page">
      <h1 className="title">What could actually help</h1>
      <p className="mt-6 max-w-2xl text-lg leading-relaxed opacity-80">
        Standard pedestrian-safety engineering treatments, from the Federal Highway
        Administration&apos;s Proven Safety Countermeasures program, NACTO&apos;s Urban Street
        Design Guide, and SFMTA&apos;s own Vision Zero Quick-Build Toolkit — not invented for this
        project. Matched loosely to the kinds of contributing factors that actually show up in the
        crash data, so a volunteer has a starting vocabulary for what to ask for.
      </p>

      <div className="mt-10 max-w-3xl bg-wash p-6 leading-relaxed">
        <strong>This is general reference material, not a tool recommendation.</strong> The chat
        assistant does not yet have a tool that matches a specific intersection&apos;s actual crash
        pattern to a specific treatment and asserts it as verified — that distinction matters here.
        Figuring out which treatment fits a real intersection is an engineering judgment call that
        needs a site visit, not something this page or the chatbot should claim to settle. Use this
        as a starting vocabulary for a conversation with SFMTA, not a diagnosis.
      </div>

      <div className="rows mt-14 border-t-2 border-foreground pt-5">
        {ENTRIES.map((e) => (
          <div key={e.pattern} className="grid gap-x-12 gap-y-4 md:grid-cols-[14rem_minmax(0,1fr)]">
            <div>
              <h2 className="text-xl leading-snug font-semibold tracking-tight">{e.pattern}</h2>
              <p className="mt-2 text-sm opacity-70">Seen as: {e.seenAs}</p>
            </div>
            <div>
              <ul className="list-disc space-y-2 pl-5 leading-relaxed marker:text-accent">
                {e.treatments.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
              <p className="mt-4 text-sm opacity-70">
                Source:{" "}
                {e.sources.map((s, i) => (
                  <span key={s}>
                    {i > 0 && ", "}
                    <a href={SOURCES[s].url} className="underline underline-offset-2">
                      {SOURCES[s].name}
                    </a>
                  </span>
                ))}
              </p>
            </div>
          </div>
        ))}
      </div>

      <section className="section">
        <h2 className="heading">These treatments are already working in SF</h2>
        <p className="max-w-2xl leading-relaxed">
          San Francisco adopted a citywide{" "}
          <a
            href="https://www.sf.gov/street-safety-initiative"
            className="underline underline-offset-2"
          >
            Street Safety Initiative
          </a>{" "}
          in December 2025, and SFMTA&apos;s{" "}
          <a
            href="https://www.sfmta.com/blog/2026-year-review-safer-streets-more-livable-san-francisco"
            className="underline underline-offset-2"
          >
            2026 year-in-review
          </a>{" "}
          reports concrete results from exactly these kinds of treatments: 925 intersection upgrades
          on the High Injury Network, 700 crosswalks upgraded plus 160+ new ones, 222 residential
          traffic-calming installations, and an 87% average reduction in excessive speeding on
          streets with speed cameras. This isn&apos;t a hypothetical toolbox — it&apos;s what the
          city is actively building out right now.
        </p>
      </section>

      <p className="mt-16 max-w-2xl text-sm opacity-70">
        See the{" "}
        <a href="/tools" className="underline underline-offset-2">
          tools page
        </a>{" "}
        for what the chat assistant can check today, or the{" "}
        <a href="/journal" className="underline underline-offset-2">
          build journal
        </a>{" "}
        for the design decision behind keeping suggestions grounded instead of letting the model
        invent them.
      </p>
    </div>
  );
}
