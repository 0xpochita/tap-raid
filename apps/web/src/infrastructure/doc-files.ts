import { readFileSync } from "node:fs";
import { join } from "node:path";
import { docPages } from "../application/docs-menu.ts";
import { parseDoc, sectionsOf } from "../application/docs.ts";

const FOLDER = join(process.cwd(), "content", "docs");

export const readMarkdown = (slug: string) => {
  const isKnown = docPages.some((page) => page.slug === slug);
  return isKnown ? readFileSync(join(FOLDER, `${slug}.md`), "utf8") : null;
};

export function readDoc(slug: string) {
  const markdown = readMarkdown(slug);
  return markdown === null ? null : parseDoc(markdown);
}

export const readDocSections = () =>
  docPages.flatMap(({ slug }) => {
    const doc = readDoc(slug);
    return doc ? sectionsOf(slug, doc) : [];
  });
