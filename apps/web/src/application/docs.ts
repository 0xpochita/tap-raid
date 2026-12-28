export type Inline =
  | { kind: "text" | "strong" | "code"; text: string }
  | { kind: "link"; text: string; href: string };

export type Block =
  | { kind: "heading"; level: 2 | 3; id: string; text: string }
  | { kind: "paragraph" | "note" | "code"; text: string }
  | { kind: "list"; isOrdered: boolean; items: string[] }
  | { kind: "table"; head: string[]; rows: string[][] }
  | { kind: "figure"; caption: string; source: string; width: number; height: number };

export type Doc = { title: string; summary: string; blocks: Block[] };

export type DocSection = { slug: string; page: string; id: string; heading: string; text: string };

const INLINE = /\*\*(.+?)\*\*|`(.+?)`|\[(.+?)\]\((.+?)\)/g;
const FIGURE = /^!\[(.*)\]\((\S+?)(?: "(\d+)x(\d+)")?\)$/;
const NUMBERED = /^\d+\. /;
const FENCE = "```";
const RESULTS = 8;

export function readInline(text: string): Inline[] {
  const parts: Inline[] = [];
  let at = 0;
  for (const match of text.matchAll(INLINE)) {
    const [whole, strong, code, label, href] = match;
    if (match.index > at) parts.push({ kind: "text", text: text.slice(at, match.index) });
    if (strong) parts.push({ kind: "strong", text: strong });
    else if (code) parts.push({ kind: "code", text: code });
    else parts.push({ kind: "link", text: label, href });
    at = match.index + whole.length;
  }
  if (at < text.length) parts.push({ kind: "text", text: text.slice(at) });
  return parts;
}

export const plainText = (text: string) =>
  readInline(text)
    .map((part) => part.text)
    .join("");

export const anchorOf = (heading: string) =>
  heading
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const cellsOf = (line: string) =>
  line
    .split("|")
    .slice(1, -1)
    .map((cell) => cell.trim());

function readBlock(chunk: string): Block {
  const lines = chunk.split("\n");
  const [first] = lines;
  if (first.startsWith("## ") || first.startsWith("### ")) {
    const text = first.replace(/^#+ /, "");
    return { kind: "heading", level: first.startsWith("### ") ? 3 : 2, id: anchorOf(text), text };
  }
  if (first.startsWith(FENCE)) return { kind: "code", text: lines.slice(1, -1).join("\n") };
  if (first.startsWith("> ")) {
    return { kind: "note", text: lines.map((line) => line.slice(2)).join(" ") };
  }
  if (first.startsWith("|")) {
    return { kind: "table", head: cellsOf(first), rows: lines.slice(2).map(cellsOf) };
  }
  if (first.startsWith("- ")) {
    return { kind: "list", isOrdered: false, items: lines.map((line) => line.slice(2)) };
  }
  if (NUMBERED.test(first)) {
    return { kind: "list", isOrdered: true, items: lines.map((line) => line.replace(NUMBERED, "")) };
  }
  const figure = FIGURE.exec(first);
  if (figure) {
    const [, caption, source, width, height] = figure;
    return { kind: "figure", caption, source, width: Number(width), height: Number(height) };
  }
  return { kind: "paragraph", text: lines.join(" ") };
}

export function parseDoc(markdown: string): Doc {
  const [title, summary, ...chunks] = markdown.trim().split(/\n{2,}/);
  return { title: title.replace(/^# /, ""), summary, blocks: chunks.map(readBlock) };
}

function textOf(block: Block) {
  if (block.kind === "list") return block.items.map(plainText).join(" ");
  if (block.kind === "table") return [block.head, ...block.rows].flat().map(plainText).join(" ");
  if (block.kind === "figure") return block.caption;
  return plainText(block.text);
}

export function sectionsOf(slug: string, { title, summary, blocks }: Doc): DocSection[] {
  const sections = [{ slug, page: title, id: "", heading: "", text: summary }];
  for (const block of blocks) {
    if (block.kind === "heading") {
      sections.push({ slug, page: title, id: block.id, heading: block.text, text: "" });
    } else {
      const section = sections[sections.length - 1];
      section.text = `${section.text} ${textOf(block)}`.trim();
    }
  }
  return sections;
}

const TITLE_SCORE = 6;
const HEADING_SCORE = 4;
const TEXT_SCORE = 1;

function scoreOf({ page, heading, text }: DocSection, word: string) {
  const isIn = (place: string) => place.toLowerCase().includes(word);
  return (
    (isIn(page) ? TITLE_SCORE : 0) +
    (isIn(heading) ? HEADING_SCORE : 0) +
    (isIn(text) ? TEXT_SCORE : 0)
  );
}

export function searchDocs(sections: DocSection[], query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  return sections
    .map((section) => {
      const scores = words.map((word) => scoreOf(section, word));
      const isMatch = scores.every((score) => score > 0);
      return { section, score: isMatch ? scores.reduce((total, score) => total + score, 0) : 0 };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, RESULTS)
    .map(({ section }) => section);
}
