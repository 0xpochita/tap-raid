export const ROWS = 16;
export const TARGET_USD = 844;
export const COLUMN_SECONDS = 5;
export const FEE_COLUMNS = 36;

const SUPPLY = 1_000_000_000;
const START_VALUE = 300;
const END_VALUE = 3000;
const START_FEE = 0.2;
const END_FEE = 0.01;
const SAFETY_CUT = 0.01;
const ROW_WEIGHTS = [1, 1, 1, 4, 1, 1, 1, 4, 1, 1, 1, 4, 1, 1, 1, 8];

const sqrtPrices = Array.from({ length: ROWS + 1 }, (_, row) =>
  Math.sqrt((START_VALUE * (END_VALUE / START_VALUE) ** (row / ROWS)) / SUPPLY),
);
const relativeCosts = ROW_WEIGHTS.map(
  (weight, row) => weight * (sqrtPrices[row + 1] - sqrtPrices[row]),
);
const liquidityUnit =
  TARGET_USD / relativeCosts.reduce((total, cost) => total + cost, 0);
const liquidity = ROW_WEIGHTS.map((weight) => weight * liquidityUnit);

export const rowCosts = relativeCosts.map((cost) => cost * liquidityUnit);

const rowStarts = rowCosts.map((_, row) =>
  rowCosts.slice(0, row).reduce((total, cost) => total + cost, 0),
);

export const rowEnd = (row: number) => rowStarts[row] + rowCosts[row];

export const isArmoured = (row: number) => ROW_WEIGHTS[row] > 1;

export const rowAt = (raised: number) =>
  Math.max(
    0,
    rowStarts.findLastIndex((start) => raised >= start),
  );

export function positionAt(raised: number) {
  const row = rowAt(raised);
  return row + Math.min(1, (raised - rowStarts[row]) / rowCosts[row]);
}

const sqrtPriceAt = (raised: number, row: number) =>
  sqrtPrices[row] + (raised - rowStarts[row]) / liquidity[row];

export const priceAt = (raised: number) =>
  sqrtPriceAt(raised, rowAt(raised)) ** 2;

export const valueAt = (raised: number) => priceAt(raised) * SUPPLY;

export const rowTopValue = (row: number) => sqrtPrices[row + 1] ** 2 * SUPPLY;

export const columnAt = (seconds: number) =>
  Math.floor(seconds / COLUMN_SECONDS);

export const feeAt = (column: number, columns = FEE_COLUMNS) =>
  START_FEE * (END_FEE / START_FEE) ** (Math.min(column, columns) / columns);

export const minimumTokens = (row: number, fee: number) =>
  ((1 - fee) / sqrtPrices[row + 1] ** 2) * (1 - SAFETY_CUT);

export function tokensBetween(from: number, to: number) {
  let tokens = 0;
  for (let row = rowAt(from); row < ROWS && rowStarts[row] < to; row++) {
    const low = sqrtPriceAt(Math.max(from, rowStarts[row]), row);
    const high = sqrtPriceAt(Math.min(to, rowStarts[row] + rowCosts[row]), row);
    tokens += liquidity[row] * (1 / low - 1 / high);
  }
  return tokens;
}

export function raisedAfterSelling(raised: number, tokens: number) {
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
