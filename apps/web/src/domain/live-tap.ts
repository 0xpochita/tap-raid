import { feeAt } from "./curve.ts";
import type { Curve } from "./curve.ts";
import { isTapAmount } from "./raid.ts";

const ROUNDING = 1e-6;
const ROW_EDGE = 0.5;

type LiveTap = {
  row: number;
  column: number;
  amount: number;
  raised: number;
  currentColumn: number;
  balance: number;
};

export function snapToRow(curve: Curve, raised: number) {
  const end = curve.rowEnd(curve.rowAt(raised));
  const isLastRow = end >= curve.target - ROW_EDGE;
  return !isLastRow && end - raised < ROW_EDGE ? end : raised;
}

export function planTap(curve: Curve, tap: LiveTap) {
  const { row, column, amount, currentColumn, balance } = tap;
  const raised = snapToRow(curve, tap.raised);
  if (!isTapAmount(amount)) return "failed";
  if (raised >= curve.target) return "over";
  if (currentColumn !== column) return "late";
  if (curve.rowAt(raised) !== row) return "moved";
  if (balance < amount) return "no-cash";
  const minimum = curve.minimumTokens(row, feeAt(column));
  const { next, spent } = curve.fill({ raised, fee: feeAt(column), amount, minimum });
  const isWhole = amount - spent < ROUNDING;
  const isFinalBlow = curve.target - next < ROUNDING;
  return {
    offered: isWhole || isFinalBlow ? amount : spent,
    minimumTokens: Math.max(ROUNDING, minimum * spent),
  };
}
