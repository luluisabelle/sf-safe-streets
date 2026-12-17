import fs from "fs";
import path from "path";
import matter from "gray-matter";

export interface JournalEntry {
  slug: string;
  title: string;
  date: string;
  summary: string;
  content: string;
}

// Entries live in ../docs/entries at the repo root, not inside site/, so the
// build log is a single source of truth shared by the repo README and the
// published site.
const ENTRIES_DIR = path.join(process.cwd(), "..", "docs", "entries");

export function getAllEntries(): JournalEntry[] {
  if (!fs.existsSync(ENTRIES_DIR)) return [];

  const files = fs.readdirSync(ENTRIES_DIR).filter((f) => f.endsWith(".md"));

  const entries = files.map((filename) => {
    const raw = fs.readFileSync(path.join(ENTRIES_DIR, filename), "utf8");
    const { data, content } = matter(raw);
    const slug = filename.replace(/\.md$/, "");

    const date =
      data.date instanceof Date
        ? data.date.toISOString().slice(0, 10)
        : (data.date ?? slug.slice(0, 10));

    return {
      slug,
      title: data.title ?? slug,
      date,
      summary: data.summary ?? "",
      content,
    };
  });

  return entries.sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function getEntry(slug: string): JournalEntry | undefined {
  return getAllEntries().find((e) => e.slug === slug);
}
