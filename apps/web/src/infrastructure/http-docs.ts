import type { DocSection } from "@/application/docs";

let sections: Promise<DocSection[]> | null = null;

async function ask<Answer>(path: string, read: (response: Response) => Promise<Answer>) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`The docs answered ${response.status}`);
  return read(response);
}

export function loadDocSections() {
  sections ??= ask<DocSection[]>("/docs/search", (response) => response.json()).catch(
    (error: unknown) => {
      sections = null;
      throw error;
    },
  );
  return sections;
}

export const markdownPath = (slug: string) => `/docs/markdown/${slug}`;

export const loadMarkdown = (slug: string) =>
  ask(markdownPath(slug), (response) => response.text());
