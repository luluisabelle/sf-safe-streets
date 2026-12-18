import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { getAllEntries, getEntry } from "@/lib/journal";

export function generateStaticParams() {
  return getAllEntries().map((entry) => ({ slug: entry.slug }));
}

export default async function JournalEntryPage({
  params,
}: PageProps<"/journal/[slug]">) {
  const { slug } = await params;
  const entry = getEntry(slug);
  if (!entry) notFound();

  return (
    <article className="page">
      <h1 className="title max-w-4xl">{entry.title}</h1>
      <div className="section !mt-12">
        <div className="flex justify-between gap-4 text-sm md:flex-col md:justify-start md:gap-1">
          <time className="tabular-nums opacity-70">{entry.date}</time>
          <Link href="/journal" className="underline underline-offset-2 hover:text-accent md:self-start">
            All entries
          </Link>
        </div>
        <div className="prose prose-neutral dark:prose-invert min-w-0 max-w-2xl [&>:first-child]:mt-0">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {entry.content}
          </ReactMarkdown>
        </div>
      </div>
    </article>
  );
}
