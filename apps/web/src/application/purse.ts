import { changeBalance, spendable } from "../domain/purse.ts";
import type { Currency } from "../domain/money.ts";
import type { Prices, Purse } from "../domain/purse.ts";
import type { RaidSession } from "./raid-session.ts";
import type { Store } from "./store.ts";

export const startingPurse: Purse = { USDC: 100, SOL: 1, pay: "USDC" };

export const addTestFunds = (purse: Purse): Purse => ({
  ...purse,
  USDC: purse.USDC + startingPurse.USDC,
  SOL: purse.SOL + startingPurse.SOL,
});

const SMALLEST_CHANGE = 1e-9;

export class RaidPurse {
  #session: RaidSession;
  #store: Store<Purse>;
  #prices: Prices;
  #held = 0;

  constructor(session: RaidSession, store: Store<Purse>, prices: Prices) {
    this.#session = session;
    this.#store = store;
    this.#prices = prices;
  }

  open() {
    this.#load();
    const stopSaving = this.#session.subscribe(() => this.#save());
    const stopFollowing = this.#store.subscribe(() => this.#follow());
    return () => {
      stopSaving();
      stopFollowing();
    };
  }

  payWith(currency: Currency) {
    this.#session.cancelTraps();
    this.#store.write({ ...this.#store.read(), pay: currency });
    this.#follow();
  }

  addFunds() {
    this.#store.write(addTestFunds(this.#store.read()));
    this.#follow();
  }

  #follow() {
    const balance = spendable(this.#store.read(), this.#prices);
    if (Math.abs(balance - this.#held) < SMALLEST_CHANGE) return;
    if (balance < this.#held) this.#session.cancelTraps();
    this.#load();
  }

  #load() {
    const balance = spendable(this.#store.read(), this.#prices);
    const missing = balance - this.#session.held;
    this.#held = balance;
    this.#session.deposit(missing);
  }

  #save() {
    const change = this.#session.held - this.#held;
    if (Math.abs(change) < SMALLEST_CHANGE) return;
    this.#held = this.#session.held;
    this.#store.write(changeBalance(this.#store.read(), change, this.#prices));
  }
}
