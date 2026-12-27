import assert from "node:assert/strict";
import { test } from "node:test";
import { miniCurve } from "./curve.ts";
import { exitValue, isReached, planExit } from "./exit.ts";

test("a target above fires at or over its row, a target below at or under it", () => {
  const up = planExit(6, 3);
  const down = planExit(1, 3);
  assert.ok(up && down);
  assert.deepEqual([5, 6, 9].map((row) => isReached(up, row)), [false, true, true]);
  assert.deepEqual([2, 1, 0].map((row) => isReached(down, row)), [false, true, true]);
  assert.equal(planExit(3, 3), null);
});

test("a higher target pays more for the same coins", () => {
  const tokens = miniCurve.tokensBetween(miniCurve.rowEnd(1), miniCurve.rowEnd(1) + 0.001);
  const values = [4, 8, 15].map((row) =>
    exitValue(miniCurve, { row, isAbove: true }, tokens, 0.01),
  );
  assert.ok(values[0] > 0.001 && values[1] > values[0] && values[2] > values[1]);
});
