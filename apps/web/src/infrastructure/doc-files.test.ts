import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { docPages, docPath } from "../application/docs-menu.ts";
import { readInline } from "../application/docs.ts";
import type { Block, Doc } from "../application/docs.ts";
import { ROWS, feeAt, isArmoured, miniCurve } from "../domain/curve.ts";
import { readDoc, readDocSections, readMarkdown } from "./doc-files.ts";

const CHARTS = ["chart:fee", "chart:rows"];
const VIDEO_SITE = "https://youtu.be/";
const OTHER_PAGES = ["/mainnet/launch", "/devnet/launch", "/devnet/profile", "/mainnet/raiders"];
const SECONDS_PER_COLUMN = 5;

const docs = docPages.map((page) => {
  const doc = readDoc(page.slug);
  assert.ok(doc, page.slug);
  return { ...page, doc };
});

const textsOf = (block: Block) => {
  if (block.kind === "list") return block.items;
  if (block.kind === "table") return block.rows.flat();
  return block.kind === "figure" ? [] : [block.text];
};

const linksIn = ({ blocks }: Doc) =>
  blocks
    .flatMap(textsOf)
    .flatMap(readInline)
    .flatMap((part) => (part.kind === "link" ? [part.href] : []));

function tableOf(slug: string, column: string) {
  const table = readDoc(slug)?.blocks.find(
    (block) => block.kind === "table" && block.head.includes(column),
  );
  assert.ok(table?.kind === "table", `${slug} has a table with ${column}`);
  return table.rows;
}

test("every page in the menu has one file with the same title", () => {
  const files = readdirSync("content/docs").map((name) => name.replace(".md", ""));
  assert.deepEqual(files.toSorted(), docPages.map(({ slug }) => slug).toSorted());
  for (const { title, doc } of docs) assert.equal(doc.title, title);
});

test("a page outside the menu is never read from disk", () => {
  assert.equal(readMarkdown("../../package"), null);
});

test("every link inside the docs leads somewhere", () => {
  const known = [...docPages.map(({ slug }) => docPath(slug)), ...OTHER_PAGES];
  for (const { slug, doc } of docs) {
    for (const href of linksIn(doc)) {
      assert.ok(href.startsWith("https://") || known.includes(href), `${slug} links to ${href}`);
    }
  }
});

test("every figure exists and every heading has its own anchor", () => {
  for (const { slug, doc } of docs) {
    for (const block of doc.blocks) {
      if (block.kind !== "figure" || CHARTS.includes(block.source)) continue;
      const isVideo = block.source.startsWith(VIDEO_SITE);
      const file = isVideo ? `/docs/${block.source.replace(VIDEO_SITE, "")}.webp` : block.source;
      assert.ok(existsSync(`public${file}`), `${slug} shows ${file}`);
      const poster = file.replace(".mp4", ".webp");
      assert.ok(existsSync(`public${poster}`), `${slug} has a poster for ${block.source}`);
      assert.ok(block.width > 0 && block.height > 0, `${slug} sizes ${block.source}`);
    }
    const anchors = doc.blocks.flatMap((block) => (block.kind === "heading" ? [block.id] : []));
    assert.equal(new Set(anchors).size, anchors.length, slug);
  }
});

test("the row table matches the curve", () => {
  const expected = Array.from({ length: ROWS }, (_, row) => [
    `${row + 1}${isArmoured(row) ? ", ice" : ""}`,
    `${miniCurve.valueAt(row > 0 ? miniCurve.rowEnd(row - 1) : 0).toFixed(3)} SOL`,
    `${miniCurve.rowCosts[row].toFixed(4)} SOL`,
    `${((miniCurve.rowCosts[row] / miniCurve.target) * 100).toFixed(1)}%`,
  ]);
  assert.deepEqual(tableOf("price-rows", "Share of the raid"), expected);
});

test("the fee and multiple tables match the curve", () => {
  const feeAfter = (clock: string) => {
    const [minutes, seconds] = clock.split(":").map(Number);
    return feeAt((minutes * 60 + seconds) / SECONDS_PER_COLUMN);
  };
  const percentOf = (fee: number) => `${(fee * 100).toFixed(1)}%`;
  for (const [clock, fee] of tableOf("launch-fee", "Fee")) {
    assert.equal(fee, percentOf(feeAfter(clock)));
  }
  for (const [clock, fee, multiple] of tableOf("wait-out-the-fee", "Multiple in row 4")) {
    assert.equal(fee, percentOf(feeAfter(clock)));
    assert.equal(multiple, `${miniCurve.multipleIfWon(3, feeAfter(clock)).toFixed(1)}x`);
  }
  for (const [row, multiple] of tableOf("multiples", "Multiple")) {
    assert.equal(multiple, `${miniCurve.multipleIfWon(Number(row) - 1, 0.01).toFixed(1)}x`);
  }
});

test("the search index covers every page", () => {
  const pages = new Set(readDocSections().map(({ slug }) => slug));
  assert.equal(pages.size, docPages.length);
});
