import type { Swap } from "../domain/live-raid.ts";

export type LiveCoin = { symbol: string; name: string; picture: string };

export type LiveRaidSummary = LiveCoin & {
  pool: string;
  startedAt: number;
  raised: number;
  target: number;
  isOver: boolean;
};

export type LiveRaidState = LiveRaidSummary & {
  now: number;
  finishedAt: number | null;
  normalPool: string | null;
  swaps: Swap[];
};

export type Balance = { raid: number; sol: number };

export type TapOrder = { row: number; column: number; amount: number };

export const shortenAddress = (address: string) =>
  `${address.slice(0, 4)}...${address.slice(-4)}`;

export type Refusal =
  | "moved" | "late" | "price" | "no-cash" | "over" | "nothing" | "failed" | "busy";

export type Outcome =
  | { status: "done"; signature: string }
  | { status: "refused"; reason: Refusal };

export type LiveRaidGateway = {
  list(): Promise<LiveRaidSummary[]>;
  read(pool: string): Promise<LiveRaidState>;
  balance(): Promise<Balance>;
  tap(pool: string, order: TapOrder): Promise<Outcome>;
  sell(pool: string): Promise<Outcome>;
  quotePlayToken(sol: number): Promise<number>;
  buyPlayToken(sol: number): Promise<Outcome>;
  fund(): Promise<Outcome>;
  explore(kind: "tx" | "account", address: string): string;
};

export type UnsignedOrder =
  | { status: "ready"; message: string; seal: string }
  | { status: "refused"; reason: Refusal };

export type SignedOrder = { owner: string; message: string; seal: string; signature: string };
