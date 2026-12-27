import type { Curve } from "./curve.ts";

export type Exit = { row: number; isAbove: boolean };

export const planExit = (row: number, currentRow: number): Exit | null =>
  row === currentRow ? null : { row, isAbove: row > currentRow };

export const isReached = ({ row, isAbove }: Exit, currentRow: number) =>
  isAbove ? currentRow >= row : currentRow <= row;

export function exitValue(curve: Curve, { row, isAbove }: Exit, tokens: number, fee: number) {
  const raised = isAbove ? curve.rowEnd(row - 1) : curve.rowEnd(row);
  return curve.saleValue(raised, tokens, fee);
}
