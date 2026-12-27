import { ROWS } from "../domain/curve.ts";
import type { Raid } from "../domain/raid.ts";
import { styleOf } from "./raiders.ts";

export type Random = () => number;

export const CROWD_SIZE = 40;
const TAPS_PER_SECOND = 8.5;
const SELL_SHARE = 0.01;
const SELL_PORTION = 0.3;

export function seededRandom(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
}

export class Crowd {
  #random: Random;
  #firstTrader: number;
  #pending = 0;

  constructor(random: Random, firstTrader: number) {
    this.#random = random;
    this.#firstTrader = firstTrader;
  }

  act(raid: Raid, seconds: number) {
    const wave = 1 + 0.5 * Math.sin(raid.elapsed / 4);
    this.#pending += TAPS_PER_SECOND * wave * seconds * 2 * this.#random();
    for (; this.#pending >= 1; this.#pending -= 1) this.#tapOnce(raid);
  }

  #pick(count: number) {
    return Math.floor(this.#random() * count);
  }

  #tapOnce(raid: Raid) {
    const trader = this.#firstTrader + this.#pick(CROWD_SIZE);
    const { trapShare, rowReach } = styleOf(trader);
    const choice = this.#random();
    if (choice < SELL_SHARE) {
      raid.sell(trader, SELL_PORTION);
    } else if (choice < SELL_SHARE + trapShare) {
      const row = Math.min(ROWS - 1, raid.row + this.#pick(rowReach));
      raid.tap(trader, row, raid.column + 1 + this.#pick(4));
    } else {
      raid.tap(trader, raid.row, raid.column);
    }
  }
}
