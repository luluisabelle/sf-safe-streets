import Link from "next/link";
import { getAllEntries } from "@/lib/journal";

export const metadata = {
  title: "Build journal · SaFer Streets",
};

export default function JournalIndexPage() {
  const entries = getAllEntries();

  return (
    <div className="page">
      <h1 className="title">Build journal</h1>
      <p className="mt-6 max-w-2xl text-lg leading-relaxed opacity-80">
        A dated log of what got built, what broke, and why — kept alongside the code rather than
        written after the fact.
      </p>

      <ol className="rows mt-14 border-t-2 border-foreground pt-5">
        {entries.map((entry) => (
          <li key={entry.slug}>
            <Link
              href={`/journal/${entry.slug}`}
              className="group grid gap-x-12 gap-y-1 md:grid-cols-[14rem_minmax(0,1fr)]"
            >
              <time className="pt-1 text-sm tabular-nums opacity-70">{entry.date}</time>
              <div>
                <h2 className="heading group-hover:text-accent">{entry.title}</h2>
                <p className="mt-2 max-w-2xl leading-relaxed opacity-80">{entry.summary}</p>
              </div>
            </Link>
          </li>
        ))}
        {entries.length === 0 && <p className="opacity-60">No entries yet.</p>}
      </ol>
    </div>
  );
}
