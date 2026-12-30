import { feeAt } from "./curve.ts";
import type { Curve } from "./curve.ts";

export type LaunchDraft = { name: string; symbol: string };

export const NAME_LENGTH = 24;
export const SYMBOL_LENGTH = 8;
export const LAUNCH_COST = 0.02;
export const OPENING_ROWS = 3;
const OPENING_STEPS_PER_SOL = 10_000;
const RESERVED_SYMBOLS = ["SOL", "WSOL", "USDC", "USDT", "BTC", "ETH", "JUP", "MET"];

export const cleanSymbol = (text: string) =>
  text
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, SYMBOL_LENGTH);

export function findLaunchProblem({ name, symbol }: LaunchDraft, taken: string[]) {
  const length = name.trim().length;
  if (length < 2 || length > NAME_LENGTH) {
    return `Use 2 to ${NAME_LENGTH} characters for the name.`;
  }
  if (symbol.length < 2 || cleanSymbol(symbol) !== symbol) {
    return `Use 2 to ${SYMBOL_LENGTH} letters or numbers for the ticker.`;
  }
  if (RESERVED_SYMBOLS.includes(symbol)) {
    return `$${symbol} is the ticker of a well-known coin. Pick another one.`;
  }
  if (taken.includes(symbol)) return `$${symbol} is already on the list. Pick another ticker.`;
  return null;
}

export function planOpeningBuy(curve: Curve) {
  const fee = feeAt(0);
  const exact = curve.rowEnd(OPENING_ROWS - 1) / (1 - fee);
  const spent = Math.ceil(exact * OPENING_STEPS_PER_SOL) / OPENING_STEPS_PER_SOL;
  const raised = spent * (1 - fee);
  return { spent, raised, tokens: curve.tokensBetween(0, raised) };
}

export const launchCost = (curve: Curve, hasOpeningBuy: boolean) =>
  LAUNCH_COST + (hasOpeningBuy ? planOpeningBuy(curve).spent : 0);
