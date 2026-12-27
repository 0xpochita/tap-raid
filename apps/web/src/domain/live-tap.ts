import { feeAt } from "./curve.ts";
import type { Curve } from "./curve.ts";
import { isStake } from "./money.ts";

const ROUNDING_SHARE = 1e-6;
const ROW_EDGE_SHARE = 0.005;
const SMALLEST_TOKENS = 1e-6;
const STRIKE_GRACE = 1;

type LiveTap = {
  row: number;
  column: number;
  amount: number;
  isStrike: boolean;
  raised: number;
  currentColumn: number;
  balance: number;
};

export function snapToRow(curve: Curve, raised: number) {
  const end = curve.rowEnd(curve.rowAt(raised));
  const edge = curve.stakes.lot * ROW_EDGE_SHARE;
  const isLastRow = end >= curve.target - edge;
  return !isLastRow && end - raised < edge ? end : raised;
}

export function planTap(curve: Curve, tap: LiveTap) {
  const { row, column, amount, isStrike, currentColumn, balance } = tap;
  const raised = snapToRow(curve, tap.raised);
  if (!isStake(amount, curve.stakes)) return "failed";
  if (raised >= curve.target) return "over";
  if (Math.abs(currentColumn - column) > (isStrike ? STRIKE_GRACE : 0)) return "late";
  if (curve.rowAt(raised) !== row) return "moved";
  if (balance < amount) return "no-cash";
  const minimum = curve.minimumTokens(row, feeAt(column));
  const { next, spent } = curve.fill({ raised, fee: feeAt(currentColumn), amount, minimum });
  const rounding = curve.stakes.lot * ROUNDING_SHARE;
  const isWhole = amount - spent < rounding;
  const isFinalBlow = curve.target - next < rounding;
  return {
    offered: isWhole || isFinalBlow ? amount : spent,
    minimumTokens: Math.max(SMALLEST_TOKENS, minimum * spent),
  };
}
