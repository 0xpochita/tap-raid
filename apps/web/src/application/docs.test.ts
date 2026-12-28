import assert from "node:assert/strict";
import { test } from "node:test";
import { docPages, placeOf } from "./docs-menu.ts";
import { parseDoc, readInline, searchDocs, sectionsOf } from "./docs.ts";

const page = `# Traps

Buy later.

## Set a trap

Tap **any** box, then see [Strike](/docs/strike).

- One
- Two

| Time | Fee |
| --- | --- |
| 0:00 | 20% |

> Keep the page
> open.

![A trap](/docs/trap.webp "1240x698")`;

test("a page is read into blocks", () => {
  const { title, summary, blocks } = parseDoc(page);
  assert.equal(title, "Traps");
  assert.equal(summary, "Buy later.");
  assert.deepEqual(blocks, [
    { kind: "heading", level: 2, id: "set-a-trap", text: "Set a trap" },
    { kind: "paragraph", text: "Tap **any** box, then see [Strike](/docs/strike)." },
    { kind: "list", isOrdered: false, items: ["One", "Two"] },
    { kind: "table", head: ["Time", "Fee"], rows: [["0:00", "20%"]] },
    { kind: "note", text: "Keep the page open." },
    { kind: "figure", caption: "A trap", source: "/docs/trap.webp", width: 1240, height: 698 },
  ]);
});

test("bold, code and links are read inside a line", () => {
  assert.deepEqual(readInline("Tap **any** `4x` [box](/docs/board)."), [
    { kind: "text", text: "Tap " },
    { kind: "strong", text: "any" },
    { kind: "text", text: " " },
    { kind: "code", text: "4x" },
    { kind: "text", text: " " },
    { kind: "link", text: "box", href: "/docs/board" },
    { kind: "text", text: "." },
  ]);
});

test("search needs every word and ranks titles above text", () => {
  const sections = [
    ...sectionsOf("board", { title: "Board", summary: "A trap can wait here.", blocks: [] }),
    ...sectionsOf("traps", parseDoc(page)),
  ];
  assert.deepEqual(
    searchDocs(sections, "trap").map(({ slug, id }) => `${slug}#${id}`),
    ["traps#set-a-trap", "traps#", "board#"],
  );
  assert.deepEqual(searchDocs(sections, "trap banana"), []);
  assert.deepEqual(searchDocs(sections, "  "), []);
});

test("pages follow each other in the order of the menu", () => {
  assert.equal(placeOf(docPages[0].slug)?.previous, null);
  assert.equal(placeOf(docPages[0].slug)?.next?.slug, docPages[1].slug);
  assert.equal(placeOf(docPages[docPages.length - 1].slug)?.next, null);
  assert.equal(placeOf("unknown"), null);
});
