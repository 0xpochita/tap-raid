import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ROWS,
  createCurve,
  feeAt,
  firstOpenColumn,
  mainBoss,
  miniBoss,
  miniCurve,
  secondsOpen,
} from "./curve.ts";
import { dollarStakes, readStake, solStakes } from "./money.ts";

const mainCurve = createCurve(mainBoss);

const near = (actual: number, expected: number, tolerance: number) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} vs ${expected}`);

test("row costs match the reference curve", () => {
  const expected = [13, 14, 15, 65, 17, 19, 20, 86, 23, 25, 27, 115, 31, 33, 36, 306];
  mainCurve.rowCosts.forEach((cost, row) => near(cost, expected[row], 0.51));
});

test("box minimums match the full raid reference table", () => {
  const steps = [0, 6, 12, 24, 36, 60];
  const reference: [number, number[]][] = [
    [16, [0.26, 0.28, 0.29, 0.31, 0.32, 0.33]],
    [12, [0.47, 0.5, 0.52, 0.55, 0.57, 0.58]],
    [8, [0.84, 0.89, 0.93, 0.98, 1.01, 1.03]],
    [4, [1.49, 1.58, 1.65, 1.74, 1.79, 1.84]],
    [1, [2.29, 2.43, 2.54, 2.69, 2.76, 2.83]],
  ];
  for (const [row, values] of reference) {
    values.forEach((value, index) => {
      const minimum = mainCurve.minimumTokens(row - 1, feeAt(steps[index], 60)) / 1e6;
      near(minimum, value, 0.006);
    });
  }
});

test("selling reverses buying across rows", () => {
  near(mainCurve.raisedAfterSelling(500, mainCurve.tokensBetween(40, 500)), 40, 1e-6);
});

test("the mini boss has the shape of the main boss at devnet size", () => {
  const mini = createCurve(miniBoss);
  const scale = miniBoss.target / mainCurve.target;
  mini.rowCosts.forEach((cost, row) => near(cost / scale / mainCurve.rowCosts[row], 1, 1e-9));
  near(mini.valueAt(0), 0.09, 1e-12);
  near(mini.rowTopValue(15), 0.9, 1e-12);
});

test("taps of any size keep their minimum until the boss falls", () => {
  for (const boss of [mainBoss, miniBoss]) {
    const curve = createCurve(boss);
    for (const amount of [...boss.stakes.presets, boss.stakes.largest]) {
      for (let raised = 0; curve.target - raised > curve.target * 1e-9; ) {
        const minimum = curve.minimumTokens(curve.rowAt(raised), feeAt(0));
        const { next, spent, tokens } = curve.fill({ raised, fee: feeAt(0), amount, minimum });
        assert.ok(next > raised && spent <= amount);
        assert.ok(tokens >= minimum * spent * (1 - 1e-9));
        raised = next;
      }
    }
  }
});

test("a written amount is read only inside the limits", () => {
  const dollars: [string, number][] = [["1", 1], [" $12.50 ", 12.5], ["7,35", 7.35], ["100", 100]];
  for (const [text, amount] of dollars) assert.equal(readStake(text, dollarStakes), amount);
  for (const text of ["", "0", "0.99", "100.01", "1.234", "-5", "1e2", "ten", "1,000"]) {
    assert.equal(readStake(text, dollarStakes), null, text);
  }
  assert.equal(readStake("0,0025", solStakes), 0.0025);
  for (const text of ["0.0005", "0.06", "0.00123"]) assert.equal(readStake(text, solStakes), null);
});

test("boxes close two columns before the price gets there", () => {
  assert.equal(firstOpenColumn(0), 2);
  assert.equal(firstOpenColumn(4.9), 2);
  assert.equal(firstOpenColumn(5), 3);
  assert.equal(secondsOpen(2, 4), 1);
  assert.equal(secondsOpen(2, 5), 0);
});

test("a box promises no more than the finish price pays", () => {
  const first = miniCurve.multipleIfWon(0, feeAt(36));
  const last = miniCurve.multipleIfWon(ROWS - 1, feeAt(36));
  assert.ok(first > 8 && first < 10);
  assert.ok(last < 1);
  const { tokens, spent } = miniCurve.fill({ raised: 0, fee: feeAt(36), amount: 0.001, minimum: 0 });
  assert.ok(tokens * miniCurve.finalPrice >= first * spent);
});

test("selling all coins on the curve returns what is raised, less the fee", () => {
  const tokens = miniCurve.tokensBetween(0, 0.05);
  assert.ok(Math.abs(miniCurve.saleValue(0.05, tokens, 0.01) - 0.05 * 0.99) < 1e-9);
  assert.ok(miniCurve.valueAfterWin(1_000_000) < 1_000_000 * miniCurve.finalPrice);
});
