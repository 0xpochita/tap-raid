import { LiveRaid } from "../domain/live-raid.ts";
import type { Swap } from "../domain/live-raid.ts";
import type { LiveRaidState } from "./live-raid.ts";
import { avatarFor, moodOf, shortenAddress } from "./raid-board.ts";
import type { BoardScene } from "./raid-board.ts";
import { NOBODY, curveFor } from "./read-raid.ts";

export const lengthOf = ({ finishedAt, now, startedAt }: LiveRaidState) =>
  Math.max(1, (finishedAt ?? now) - startedAt);

const spreadWithinSeconds = (swaps: Swap[]) =>
  [...Map.groupBy(swaps, ({ at }) => at).values()].flatMap((together) =>
    together.map((swap, index) => ({ ...swap, at: swap.at + index / together.length })),
  );

export class RaidReplay implements BoardScene {
  raid: LiveRaid;
  #state: LiveRaidState;
  #swaps: Swap[];

  constructor(state: LiveRaidState, time: number) {
    this.#state = state;
    this.#swaps = spreadWithinSeconds(state.swaps);
    this.raid = this.#raidAt(time);
  }

  get time() {
    return this.raid.elapsed;
  }

  get isOver() {
    return this.time >= lengthOf(this.#state);
  }

  get mood() {
    return moodOf(this.raid);
  }

  get picture() {
    return this.#state.picture;
  }

  get stake() {
    return this.raid.curve.stakes.smallest;
  }

  get dollarsPerSol() {
    return this.#state.dollarsPerSol;
  }

  readonly isAiming = false;

  readonly exit = null;

  saleAt = () => null;

  nameOf = (trader: number) => shortenAddress(this.raid.traders[trader]);

  avatarOf = (trader: number) => avatarFor(this.raid.traders[trader]);

  isSpotlit = () => false;

  seek(time: number) {
    this.raid = this.#raidAt(time);
  }

  advance(seconds: number) {
    this.raid.advance(seconds);
    this.raid.absorb(this.#swapsUntil(this.time), this.#state.startedAt);
  }

  #swapsUntil(time: number) {
    const isEnd = time >= lengthOf(this.#state);
    return this.#swaps.filter(({ at }) => isEnd || at - this.#state.startedAt <= time);
  }

  #raidAt(time: number) {
    const raid = new LiveRaid(curveFor(this.#state), NOBODY);
    raid.sync(Math.min(time, lengthOf(this.#state)));
    raid.absorb(this.#swapsUntil(time), this.#state.startedAt);
    return raid;
  }
}
