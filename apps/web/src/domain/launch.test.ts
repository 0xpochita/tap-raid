import assert from "node:assert/strict";
import { test } from "node:test";
import { feeAt, miniCurve } from "./curve.ts";
import { OPENING_ROWS, launchCost, planOpeningBuy } from "./launch.ts";

test("the opening buy leaves exactly three rows below the price", () => {
  const { spent, raised, tokens } = planOpeningBuy(miniCurve);
  assert.equal(miniCurve.rowAt(raised), OPENING_ROWS);
  assert.ok(raised - miniCurve.rowEnd(OPENING_ROWS - 1) < 0.0001);
  const filled = miniCurve.fill({ raised: 0, fee: feeAt(0), amount: spent, minimum: 0 });
  assert.ok(Math.abs(filled.tokens - tokens) < 1e-6 * tokens);
});

test("a launch without the opening buy costs only the pool", () => {
  assert.equal(launchCost(miniCurve, false), 0.02);
  assert.ok(launchCost(miniCurve, true) > 0.03);
});
