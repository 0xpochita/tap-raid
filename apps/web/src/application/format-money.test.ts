import assert from "node:assert/strict";
import { test } from "node:test";
import { formatMarketCap } from "./format-money.ts";

test("market caps read like dollars at every size", () => {
  const shown = [0.1, 5, 16.66, 50, 20_000].map((sol) => formatMarketCap(sol, 60));
  assert.deepEqual(shown, ["$6.00", "$300", "$1.0K", "$3.0K", "$1.20M"]);
});

test("without a SOL price the market cap stays in SOL", () => {
  assert.equal(formatMarketCap(0.0901, null), "0.090");
});
