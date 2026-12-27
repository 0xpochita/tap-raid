import type { Currency } from "./money.ts";

export type Purse = Record<Currency, number> & { pay: Currency };

export type Prices = Record<Currency, number>;

export const spendable = (purse: Purse, prices: Prices) => purse[purse.pay] * prices[purse.pay];

export const changeBalance = (purse: Purse, dollars: number, prices: Prices): Purse => ({
  ...purse,
  [purse.pay]: Math.max(0, purse[purse.pay] + dollars / prices[purse.pay]),
});
