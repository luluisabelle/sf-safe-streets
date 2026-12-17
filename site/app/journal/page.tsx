import Link from "next/link";
import { getAllEntries } from "@/lib/journal";

export const metadata = {
  title: "Build journal · SF Safe Streets Assistant",
};

export default function JournalIndexPage() {
  const entries = getAllEntries();

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-2xl font-semibold">Build journal</h1>
      <p className="mt-2 opacity-70">
        A dated log of what got built, what broke, and why — kept alongside
        the code rather than written after the fact.
      </p>

      <ol className="mt-10 space-y-8">
        {entries.map((entry) => (
          <li key={entry.slug}>
            <Link href={`/journal/${entry.slug}`} className="block group">
              <time className="text-sm opacity-60">{entry.date}</time>
              <h2 className="text-lg font-medium group-hover:underline">
                {entry.title}
              </h2>
              <p className="mt-1 opacity-70">{entry.summary}</p>
            </Link>
          </li>
        ))}
        {entries.length === 0 && (
          <p className="opacity-60">No entries yet.</p>
        )}
      </ol>
    </div>
  );
}
