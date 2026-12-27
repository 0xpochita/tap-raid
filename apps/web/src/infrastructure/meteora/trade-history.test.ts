import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { TradeHistory } from "./trade-history.ts";

const swap = (signature: string, at: number) => ({
  signature, trader: "a", isBuy: true, spent: 1, tokens: 1, raised: 1, at,
});

test("trades survive a restart, in order and without doubles", () => {
  const folder = mkdtempSync(join(tmpdir(), "trades-"));
  const history = new TradeHistory("pool", folder);
  history.add([swap("b", 20)]);
  history.add([swap("a", 10), swap("b", 20)]);
  history.readUpTo("b");
  const reopened = new TradeHistory("pool", folder);
  assert.deepEqual(reopened.swaps.map(({ signature }) => signature), ["a", "b"]);
  assert.equal(reopened.last, "b");
});

test("an unreadable file starts an empty history", () => {
  const folder = mkdtempSync(join(tmpdir(), "trades-"));
  writeFileSync(join(folder, "pool.json"), "{");
  assert.deepEqual(new TradeHistory("pool", folder).swaps, []);
});
