import type { Currency } from "../domain/purse.ts";

export type Purchase = { received: number; receipt: string | null };

export type RaidExchange = {
  accepts: readonly Currency[];
  isDemo: boolean;
  presets: Partial<Record<Currency, number[]>>;
  quote(currency: Currency, paid: number): Promise<number>;
  buy(currency: Currency, paid: number): Promise<Purchase>;
};

export class ExchangeError extends Error {}
