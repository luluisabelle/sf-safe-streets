export const metadata = {
  title: "Data sources · SaFer Streets",
};

const DATASETS = [
  {
    name: "Traffic Crashes Resulting in Injury",
    url: "https://data.sfgov.org/d/ubvf-ztfx",
    role: "The core dataset. One row per crash, from CHP 555 crash reports. Used by every tool to find and rank locations.",
  },
  {
    name: "Parties Involved in Traffic Crashes",
    url: "https://data.sfgov.org/d/8gtc-pjc6",
    role: "One row per party (driver, pedestrian, cyclist) in a crash. The source for mode detection (mviw field) and contributing-factor data.",
  },
  {
    name: "Victims Involved in Traffic Crashes",
    url: "https://data.sfgov.org/d/nwes-mmgh",
    role: "One row per injured/killed person. Has victim age, role, and injury severity -- not yet used by a tool (see the known gaps below).",
  },
  {
    name: "Traffic Crashes Resulting in Fatality",
    url: "https://data.sfgov.org/d/dau3-4s8f",
    role: "Fatality-specific records, including whether the location was on past versions of the High Injury Network.",
  },
  {
    name: "2022 High Injury Network",
    url: "https://data.sfgov.org/d/8vtn-qytr",
    role: "SF Department of Public Health's map of street segments with the most severe/fatal injuries, 2017-2022. Matched to crash records by CNN segment ID.",
  },
  {
    name: "SFMTA Projects - Polygons",
    url: "https://data.sf.gov/Transportation/SFMTA-Projects-Polygons/6ibt-jpn7",
    role: "Capital and Quick-Build project boundaries, for checking whether a safety fix has already been built. Not yet wired into a tool.",
  },
];

const CAVEATS = [
  {
    title: "The High Injury Network only reflects severe/fatal injuries",
    body: "It's derived from 2017-2022 severe and fatal crashes only. A street with many minor-injury crashes but no severe ones won't be on it -- and being on it isn't a prediction of future risk, it's a record of the past.",
  },
  {
    title: "Pedestrian involvement isn't one field",
    body: "type_of_collision='Vehicle/Pedestrian' only catches crashes where that was the primary collision mechanic. A pedestrian hit during a vehicle-on-vehicle rear-end or broadside shows up instead via mviw='Pedestrian'. We found this the hard way -- our first pass undercounted pedestrian crashes in the Mission by about 30% before catching it. See the build journal entry for that day.",
  },
  {
    title: "Roughly half of crashes can't be matched to the HIN",
    body: 'The join between crash records and HIN segments relies on a shared CNN segment ID, which is simply missing on about half of crash records. Unmatched means unknown, not "not on the network" -- the tools are built to say so explicitly rather than guess.',
  },
  {
    title: "Near misses aren't in any official dataset",
    body: "Everything here is post-crash data. A dangerous intersection where people routinely have to jump out of the way, but no one's been hit yet, won't show up in any of this.",
  },
];

export default function DataPage() {
  return (
    <div className="page">
      <h1 className="title">Data sources</h1>
      <p className="mt-6 max-w-2xl text-lg leading-relaxed opacity-80">
        Everything comes from{" "}
        <a href="https://data.sfgov.org" className="underline underline-offset-2">
          DataSF
        </a>{" "}
        via the Socrata API. No scraping, no proprietary data -- anyone can pull the same numbers
        from the same public links.
      </p>

      <section className="section">
        <h2 className="heading">Datasets</h2>
        <div className="rows">
          {DATASETS.map((d) => (
            <div key={d.url}>
              <a
                href={d.url}
                className="text-lg font-medium underline underline-offset-4 hover:text-accent"
              >
                {d.name}
              </a>
              <p className="mt-1.5 max-w-2xl leading-relaxed opacity-80">{d.role}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <h2 className="heading">What this data can't tell you</h2>
        <div>
          <p className="max-w-2xl leading-relaxed opacity-80">
            Surfacing these matters more than hiding them -- a tool that quietly ignores its own
            data's limits produces confident-sounding wrong answers.
          </p>
          <div className="rows mt-8">
            {CAVEATS.map((c) => (
              <div key={c.title}>
                <div className="text-lg font-medium">{c.title}</div>
                <p className="mt-1.5 max-w-2xl leading-relaxed opacity-80">{c.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <h2 className="heading">City policy context</h2>
        <p className="max-w-2xl leading-relaxed opacity-80">
          Not a data source this tool queries, but useful background: San Francisco&apos;s{" "}
          <a
            href="https://www.sf.gov/street-safety-initiative"
            className="underline underline-offset-2"
          >
            Street Safety Initiative
          </a>{" "}
          (adopted December 2025) is the city&apos;s current framework for prioritizing exactly the
          kind of High Injury Network corridors this tool surfaces, and SFMTA&apos;s{" "}
          <a
            href="https://www.sfmta.com/blog/2026-year-review-safer-streets-more-livable-san-francisco"
            className="underline underline-offset-2"
          >
            2026 year-in-review
          </a>{" "}
          reports real progress against it.
        </p>
      </section>

      <p className="mt-16 max-w-2xl text-sm opacity-70">
        See{" "}
        <a
          href="https://github.com/luluisabelle/sf-safe-streets/blob/main/notebooks/01_explore_mission_pedestrian_crashes.ipynb"
          className="underline underline-offset-2"
        >
          the exploration notebook
        </a>{" "}
        for the hands-on pandas work behind these caveats, or the{" "}
        <a href="/journal" className="underline underline-offset-2">
          build journal
        </a>{" "}
        for the story of finding each one.
      </p>
    </div>
  );
}
