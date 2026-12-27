import { dollarStakes, solStakes } from "./money.ts";
import type { Stakes } from "./money.ts";

export const ROWS = 16;
export const COLUMN_SECONDS = 5;
export const FEE_COLUMNS = 36;
export const CLOSED_COLUMNS = 2;

const SUPPLY = 1_000_000_000;
const START_FEE = 0.2;
const END_FEE = 0.01;
const NORMAL_POOL_FEE = 0.02;
export const ROW_WEIGHTS = [1, 1, 1, 4, 1, 1, 1, 4, 1, 1, 1, 4, 1, 1, 1, 8];

export type BossSize = {
  startValue: number;
  endValue: number;
  target: number;
  safetyCut: number;
  stakes: Stakes;
};

export const mainBoss: BossSize = {
  startValue: 300,
  endValue: 3_000,
  target: 844,
  safetyCut: 0.01,
  stakes: dollarStakes,
};

export const miniBoss: BossSize = {
  startValue: 0.09,
  endValue: 0.9,
  target: 0.2532,
  safetyCut: 0.06,
  stakes: solStakes,
};

export const isArmoured = (row: number) => ROW_WEIGHTS[row] > 1;

export const columnAt = (seconds: number) =>
  Math.floor(seconds / COLUMN_SECONDS);

export const firstOpenColumn = (seconds: number) => columnAt(seconds) + CLOSED_COLUMNS;

export const secondsOpen = (column: number, seconds: number) =>
  (column - CLOSED_COLUMNS + 1) * COLUMN_SECONDS - seconds;

export const feeAt = (column: number, columns = FEE_COLUMNS) =>
  START_FEE * (END_FEE / START_FEE) ** (Math.min(column, columns) / columns);

type Purchase = { raised: number; fee: number; amount: number; minimum: number };

export function createCurve(size: BossSize) {
  const { startValue, endValue, target, safetyCut, stakes } = size;
  const sqrtPrices = Array.from({ length: ROWS + 1 }, (_, row) =>
    Math.sqrt((startValue * (endValue / startValue) ** (row / ROWS)) / SUPPLY),
  );
  const relativeCosts = ROW_WEIGHTS.map(
    (weight, row) => weight * (sqrtPrices[row + 1] - sqrtPrices[row]),
  );
  const liquidityUnit = target / relativeCosts.reduce((total, cost) => total + cost, 0);
  const liquidity = ROW_WEIGHTS.map((weight) => weight * liquidityUnit);
  const rowCosts = relativeCosts.map((cost) => cost * liquidityUnit);
  const rowStarts = rowCosts.map((_, row) =>
    rowCosts.slice(0, row).reduce((total, cost) => total + cost, 0),
  );

  const rowEnd = (row: number) => rowStarts[row] + rowCosts[row];

  const rowAt = (raised: number) =>
    Math.max(
      0,
      rowStarts.findLastIndex((start) => raised >= start),
    );

  function positionAt(raised: number) {
    const row = rowAt(raised);
    return row + Math.min(1, (raised - rowStarts[row]) / rowCosts[row]);
  }

  const sqrtPriceAt = (raised: number, row: number) =>
    sqrtPrices[row] + (raised - rowStarts[row]) / liquidity[row];

  const priceAt = (raised: number) => sqrtPriceAt(raised, rowAt(raised)) ** 2;

  const valueAt = (raised: number) => priceAt(raised) * SUPPLY;

  const rowTopValue = (row: number) => sqrtPrices[row + 1] ** 2 * SUPPLY;

  const minimumTokens = (row: number, fee: number) =>
    ((1 - fee) / sqrtPrices[row + 1] ** 2) * (1 - safetyCut);

  const finalPrice = sqrtPrices[ROWS] ** 2;

  const multipleIfWon = (row: number, fee: number) => minimumTokens(row, fee) * finalPrice;

  function valueAfterWin(tokens: number) {
    const pooled = target / finalPrice;
    return ((target * tokens) / (pooled + tokens)) * (1 - NORMAL_POOL_FEE);
  }

  function tokensBetween(from: number, to: number) {
    let tokens = 0;
    for (let row = rowAt(from); row < ROWS && rowStarts[row] < to; row++) {
      const low = sqrtPriceAt(Math.max(from, rowStarts[row]), row);
      const high = sqrtPriceAt(Math.min(to, rowEnd(row)), row);
      tokens += liquidity[row] * (1 / low - 1 / high);
    }
    return tokens;
  }

  function fill({ raised, fee, amount, minimum }: Purchase) {
    const fillUpTo = (next: number) => ({
      next,
      spent: Math.min(amount, (next - raised) / (1 - fee)),
      tokens: tokensBetween(raised, next),
    });
    const full = fillUpTo(Math.min(target, raised + amount * (1 - fee)));
    const keepsMinimum = full.tokens >= minimum * full.spent;
    return keepsMinimum ? full : fillUpTo(rowEnd(rowAt(raised)));
  }

  function raisedAfterSelling(raised: number, tokens: number) {
    let left = tokens;
    let level = raised;
    for (let row = rowAt(raised); row >= 0; row--) {
      const current = sqrtPriceAt(level, row);
      const available = liquidity[row] * (1 / sqrtPrices[row] - 1 / current);
      if (left <= available) {
        const next = 1 / (1 / current + left / liquidity[row]);
        return rowStarts[row] + liquidity[row] * (next - sqrtPrices[row]);
      }
      left -= available;
      level = rowStarts[row];
    }
    return 0;
  }

  const saleValue = (raised: number, tokens: number, fee: number) =>
    Math.max(0, raised - raisedAfterSelling(raised, tokens)) * (1 - fee);

  return {
    size,
    target,
    stakes,
    rowCosts,
    rowEnd,
    rowAt,
    positionAt,
    priceAt,
    valueAt,
    rowTopValue,
    minimumTokens,
    tokensBetween,
    fill,
    raisedAfterSelling,
    saleValue,
    finalPrice,
    multipleIfWon,
    valueAfterWin,
  };
}

export type Curve = ReturnType<typeof createCurve>;

export const miniCurve = createCurve(miniBoss);
