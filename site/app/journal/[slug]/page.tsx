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
      <time className="text-sm tabular-nums opacity-70">{entry.date}</time>
      <h1 className="title mt-3 max-w-4xl">{entry.title}</h1>
      <div className="prose prose-neutral dark:prose-invert mt-12 max-w-2xl">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>
          {entry.content}
        </ReactMarkdown>
      </div>
    </article>
  );
}
