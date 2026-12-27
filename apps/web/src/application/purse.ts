import { findTradeProblem, payFor } from "../domain/purse.ts";
import type { Currency, Purse } from "../domain/purse.ts";
import { ExchangeError } from "./exchange.ts";
import type { RaidExchange } from "./exchange.ts";
import type { RaidSession } from "./raid-session.ts";
import type { Store } from "./store.ts";

export const startingPurse: Purse = { raid: 0, USDC: 100, SOL: 1 };

const problems = {
  "bad-amount": "Enter an amount above zero",
  "not-enough": "You do not have that much",
};

export const addTestFunds = (purse: Purse): Purse => ({
  ...purse,
  USDC: purse.USDC + startingPurse.USDC,
  SOL: purse.SOL + startingPurse.SOL,
});

export type DemoRates = Record<Currency, number>;

export const demoExchange = (
  store: Store<Purse>,
  rates: DemoRates,
  receive: (raid: number) => void,
): RaidExchange => ({
  accepts: ["USDC", "SOL"],
  isDemo: true,
  presets: { USDC: [5, 10, 25, 50], SOL: [0.01, 0.05, 0.1, 0.25] },
  quote: async (currency, paid) => paid * rates[currency],
  buy: async (currency, paid) => {
    const trade = { currency, paid, received: paid * rates[currency] };
    const problem = findTradeProblem(store.read(), trade);
    if (problem) throw new ExchangeError(problems[problem]);
    store.write(payFor(store.read(), trade));
    receive(trade.received);
    return { received: trade.received, receipt: null };
  },
});

export const receiveInto = (store: Store<Purse>) => (raid: number) =>
  store.write({ ...store.read(), raid: store.read().raid + raid });

export function keepPurse(session: RaidSession, store: Store<Purse>) {
  session.deposit(store.read().raid);
  let held = session.held;
  return session.subscribe(() => {
    const change = session.held - held;
    if (change === 0) return;
    held = session.held;
    const { raid, ...rest } = store.read();
    store.write({ ...rest, raid: Math.max(0, raid + change) });
  });
}
