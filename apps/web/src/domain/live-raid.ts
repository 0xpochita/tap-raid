import { columnAt, feeAt, isArmoured } from "./curve.ts";
import type { Curve } from "./curve.ts";
import { snapToRow } from "./live-tap.ts";
import type { RaidView, Sale, Tap, Wallet } from "./raid.ts";

export type Swap = {
  signature: string;
  trader: string;
  isBuy: boolean;
  spent: number;
  tokens: number;
  raised: number;
  at: number;
};

const DUST_SHARE = 1e-7;
const LARGEST_DRIFT = 1.5;
const DRIFT_SHARE = 0.1;
const CHAIN_SECONDS = 4;
const GLIDE_SPEED = 4;
const GLIDE_END = 0.004;
const PLAYER = 0;
const TOUCH_AHEAD_SECONDS = 0.5;

const emptyWallet = (): Wallet => ({
  cash: 0, tokens: 0, spent: 0, cost: 0, received: 0, hits: 0, misses: 0,
});

export class LiveRaid implements RaidView {
  elapsed = 0;
  raised = 0;
  volume = 0;
  chain = 0;
  bestChain = 0;
  lastSaleAt = -Infinity;
  ownSale = { at: -Infinity, gain: 0 };
  readonly sales: Sale[] = [];
  lastArmourBreakAt = -Infinity;
  readonly taps: Tap[] = [];
  readonly trail: { time: number; position: number }[] = [{ time: 0, position: 0 }];
  readonly wallets: Wallet[] = [emptyWallet()];
  readonly traders: string[];
  readonly curve: Curve;
  #seen = new Set<string>();
  #isLoaded = false;
  #lastHitAt = -Infinity;
  #shownPosition = 0;

  constructor(curve: Curve, player: string) {
    this.curve = curve;
    this.traders = [player];
  }

  get row() {
    return this.curve.rowAt(this.raised);
  }

  get column() {
    return columnAt(this.elapsed);
  }

  get fee() {
    return feeAt(this.column);
  }

  get position() {
    return this.#shownPosition;
  }

  get price() {
    return this.curve.priceAt(this.raised);
  }

  get isDefeated() {
    return this.curve.target - this.raised < this.curve.target * DUST_SHARE;
  }

  advance(seconds: number) {
    if (!this.isDefeated) this.elapsed += seconds;
    this.#glide(seconds);
    this.#touchBoxes();
    if (this.elapsed - this.#lastHitAt > CHAIN_SECONDS) this.chain = 0;
  }

  sync(elapsed: number) {
    const drift = elapsed - this.elapsed;
    const isFarOff = Math.abs(drift) > LARGEST_DRIFT;
    this.elapsed += isFarOff ? drift : drift * DRIFT_SHARE;
  }

  absorb(swaps: Swap[], startedAt: number) {
    const fresh = swaps.filter(({ signature }) => !this.#seen.has(signature));
    for (const swap of fresh) this.#apply(swap, Math.max(0, swap.at - startedAt));
    if (!this.#isLoaded) this.#shownPosition = this.curve.positionAt(this.raised);
    this.#isLoaded = true;
    return fresh;
  }

  returnOf(trader: number) {
    const { spent, received, tokens } = this.wallets[trader];
    if (spent === 0) return null;
    const held = this.isDefeated
      ? this.curve.valueAfterWin(tokens)
      : this.curve.saleValue(this.raised, tokens, this.fee);
    return (received + held) / spent - 1;
  }

  settle(raised: number) {
    this.raised = snapToRow(this.curve, Math.min(this.curve.target, raised));
  }

  indexOf(address: string) {
    const known = this.traders.indexOf(address);
    if (known >= 0) return known;
    this.traders.push(address);
    this.wallets.push(emptyWallet());
    return this.traders.length - 1;
  }

  #apply({ signature, trader, isBuy, spent, tokens, raised }: Swap, at: number) {
    this.#seen.add(signature);
    const seenAt = this.#isLoaded ? this.elapsed : at;
    const before = this.raised;
    const index = this.indexOf(trader);
    const wallet = this.wallets[index];
    this.raised = snapToRow(this.curve, Math.min(this.curve.target, raised));
    if (!this.#isLoaded) {
      this.trail.push({ time: at, position: this.curve.positionAt(before) });
      this.trail.push({ time: at, position: this.curve.positionAt(this.raised) });
    }
    this.volume += spent;
    if (!isBuy) {
      const share = wallet.tokens > 0 ? Math.min(1, tokens / wallet.tokens) : 0;
      const cost = wallet.cost * share;
      wallet.cost -= cost;
      wallet.tokens = Math.max(0, wallet.tokens - tokens);
      wallet.received += spent;
      if (!this.#isLoaded) return;
      this.lastSaleAt = seenAt;
      if (index === PLAYER) this.ownSale = { at: seenAt, gain: spent - cost };
      else {
        const rowsDown = this.curve.rowAt(before) - this.row;
        this.sales.push({ trader: index, at: seenAt, rowsDown });
      }
      return;
    }
    wallet.tokens += tokens;
    wallet.spent += spent;
    wallet.cost += spent;
    wallet.hits += 1;
    this.chain = seenAt - this.#lastHitAt <= CHAIN_SECONDS ? this.chain + 1 : 1;
    this.bestChain = Math.max(this.bestChain, this.chain);
    this.#lastHitAt = seenAt;
    const row = this.curve.rowAt(before);
    const column = columnAt(at);
    this.taps.push({
      trader: index,
      row,
      column,
      isTrap: false,
      status: "hit",
      amount: spent,
      minimum: this.curve.minimumTokens(row, feeAt(column)),
      spent,
      tokens,
      placedAt: at,
      touchedAt: this.#openedAt(index) ?? seenAt,
      settledAt: seenAt,
    });
    if (this.#isLoaded) this.#noticeBrokenArmour(row, seenAt);
  }

  #glide(seconds: number) {
    const left = this.curve.positionAt(this.raised) - this.#shownPosition;
    if (left === 0) return;
    this.trail.push({ time: this.elapsed, position: this.#shownPosition });
    const share = Math.abs(left) < GLIDE_END ? 1 : 1 - Math.exp(-GLIDE_SPEED * seconds);
    this.#shownPosition += left * share;
  }

  #touchBoxes() {
    const row = Math.floor(this.position);
    const reached = columnAt(this.elapsed + TOUCH_AHEAD_SECONDS);
    for (const tap of this.taps) {
      const isClosed = tap.status !== "waiting" || tap.touchedAt <= this.elapsed;
      if (isClosed || tap.row !== row) continue;
      if (tap.column === this.column || tap.column === reached) tap.touchedAt = this.elapsed;
    }
  }

  #openedAt(trader: number) {
    if (trader !== PLAYER) return undefined;
    return this.taps.find((tap) => tap.status === "waiting" && tap.touchedAt <= this.elapsed)
      ?.touchedAt;
  }

  #noticeBrokenArmour(from: number, at: number) {
    const reached = this.isDefeated ? this.row + 1 : this.row;
    for (let row = from; row < reached; row++) {
      if (isArmoured(row)) this.lastArmourBreakAt = at;
    }
  }

}
