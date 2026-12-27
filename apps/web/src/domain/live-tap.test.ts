import assert from "node:assert/strict";
import { test } from "node:test";
import { createCurve, feeAt, miniBoss } from "./curve.ts";
import { planTap, snapToRow } from "./live-tap.ts";

const curve = createCurve(miniBoss);
const tap = { row: 3, column: 2, amount: 100, raised: 500, currentColumn: 2, balance: 1_000 };

test("a tap in the right box asks for the minimum shown on that box", () => {
  const plan = planTap(curve, tap);
  assert.ok(typeof plan === "object");
  assert.equal(plan.offered, 100);
  const promised = curve.minimumTokens(3, feeAt(2)) * 100;
  assert.ok(Math.abs(plan.minimumTokens / promised - 1) < 1e-9);
});

test("a tap that would break its minimum stops at the end of the row", () => {
  const raised = curve.rowEnd(3) - 10;
  const plan = planTap(curve, { ...tap, raised, amount: 1_000 });
  assert.ok(typeof plan === "object");
  assert.ok(Math.abs(plan.offered * (1 - feeAt(2)) - 10) < 1e-6);
});

test("the final blow offers the whole tap, so no dust keeps the boss alive", () => {
  const nearlyDown = [5, 0.4, 1e-6].map((left) => curve.target - left);
  for (const raised of nearlyDown) {
    const plan = planTap(curve, { ...tap, row: 15, raised, amount: 1_000 });
    assert.ok(typeof plan === "object");
    assert.equal(plan.offered, 1_000);
    const fee = feeAt(2);
    const needed = (curve.target - raised) / (1 - fee);
    assert.ok(plan.minimumTokens <= Math.max(1e-6, curve.minimumTokens(15, fee) * needed * 1.001));
  }
});

test("dust at the end of a row counts as the next row", () => {
  for (let row = 0; row < 15; row++) {
    const raised = curve.rowEnd(row) - 1e-6;
    assert.equal(planTap(curve, { ...tap, row, raised }), "moved");
    assert.ok(typeof planTap(curve, { ...tap, row: row + 1, raised }) === "object");
    assert.equal(curve.rowAt(snapToRow(curve, raised)), row + 1);
  }
});

test("a tap outside its box, budget or limits is refused", () => {
  assert.equal(planTap(curve, { ...tap, row: 4 }), "moved");
  assert.equal(planTap(curve, { ...tap, currentColumn: 3 }), "late");
  assert.equal(planTap(curve, { ...tap, balance: 99 }), "no-cash");
  assert.equal(planTap(curve, { ...tap, amount: 50 }), "failed");
  assert.equal(planTap(curve, { ...tap, amount: NaN }), "failed");
  assert.equal(planTap(curve, { ...tap, raised: curve.target }), "over");
});
