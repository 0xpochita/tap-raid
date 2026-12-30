import type { Picture } from "../domain/pictures.ts";
import type { Swap } from "../domain/live-raid.ts";

export type LiveRaidState = {
  pool: string;
  symbol: string;
  name: string;
  picture: string;
  startedAt: number;
  now: number;
  finishedAt: number | null;
  raised: number;
  target: number;
  isOver: boolean;
  dollarsPerSol: number | null;
  normalPool: string | null;
  swaps: Swap[];
};

export type LaunchOrder = {
  name: string;
  symbol: string;
  picture: Picture;
  hasOpeningBuy: boolean;
};

export type TapOrder = { row: number; column: number; amount: number; isStrike: boolean };

export type Refusal =
  | "moved" | "late" | "price" | "no-cash" | "over" | "nothing" | "failed" | "busy"
  | "cancelled" | "unconfirmed";

export type Outcome =
  | { status: "done"; signature: string }
  | { status: "refused"; reason: Refusal };

export type LiveRaidGateway = {
  read(pool: string): Promise<LiveRaidState>;
  balance(): Promise<number>;
  holding(pool: string): Promise<number>;
  tap(pool: string, order: TapOrder): Promise<Outcome>;
  sell(pool: string): Promise<Outcome>;
  graduate(pool: string): Promise<Outcome>;
  launch(order: LaunchOrder): Promise<{ outcome: Outcome; pool: string }>;
  fund(): Promise<Outcome>;
  explore(kind: "tx" | "account", address: string): string;
};

export type UnsignedOrder =
  | { status: "ready"; transaction: string; seal: string | null }
  | { status: "refused"; reason: Refusal };

export type SignedOrder = { transaction: string; seal: string; signature: string };
