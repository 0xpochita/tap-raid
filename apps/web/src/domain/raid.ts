import { COLUMN_SECONDS } from "./curve.ts";
import type { Curve } from "./curve.ts";

export type Tap = {
  trader: number;
  row: number;
  column: number;
  isTrap: boolean;
  status: "waiting" | "hit" | "missed";
  amount: number;
  minimum: number;
  spent: number;
  tokens: number;
  placedAt: number;
  touchedAt: number;
  settledAt: number;
};

export type Wallet = {
  cash: number;
  tokens: number;
  spent: number;
  cost: number;
  received: number;
  hits: number;
  misses: number;
};

export type Sale = { trader: number; at: number; rowsDown: number };

export type RaidView = {
  readonly curve: Curve;
  readonly elapsed: number;
  readonly raised: number;
  readonly volume: number;
  readonly chain: number;
  readonly bestChain: number;
  readonly lastSaleAt: number;
  readonly ownSale: { at: number; gain: number };
  readonly sales: Sale[];
  returnOf(trader: number): number | null;
  readonly lastArmourBreakAt: number;
  readonly taps: Tap[];
  readonly trail: { time: number; position: number }[];
  readonly wallets: Wallet[];
  readonly row: number;
  readonly column: number;
  readonly fee: number;
  readonly position: number;
  readonly price: number;
  readonly isDefeated: boolean;
};

export const secondsLeft = (elapsed: number, columns: number) =>
  Math.max(0, columns * COLUMN_SECONDS - elapsed);
