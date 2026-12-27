import { COLUMN_SECONDS, columnAt, feeAt, isArmoured, mainCurve } from "./curve.ts";
import type { Curve } from "./curve.ts";

export const tapSizes = [100, 200, 500, 1_000, 2_500];
export const SMALLEST_TAP = 100;
export const LARGEST_TAP = 10_000;

const WRITTEN_AMOUNT = /^(\d+|\d{1,3}([., ]\d{3})+)$/;

export const isTapAmount = (amount: number) =>
  amount >= SMALLEST_TAP && amount <= LARGEST_TAP;

export function readTapAmount(text: string) {
  const written = text.trim();
  if (!WRITTEN_AMOUNT.test(written)) return null;
  const amount = Number(written.replace(/\D/g, ""));
  return isTapAmount(amount) ? amount : null;
}

const TRAP_INTERVAL = 0.12;
const CHAIN_WINDOW = 0.6;
const TRAIL_INTERVAL = 0.1;
const DUST = 1e-4;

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
  settledAt: number;
};

export type Wallet = {
  cash: number;
  tokens: number;
  spent: number;
  hits: number;
  misses: number;
};

export type TapResult = "strike" | "trap" | "no-cash" | "closed" | "bad-amount";

export class Raid {
  elapsed = 0;
  raised = 0;
  volume = 0;
  chain = 0;
  bestChain = 0;
  lastSaleAt = -Infinity;
  lastArmourBreakAt = -Infinity;
  readonly taps: Tap[] = [];
  readonly trail: { time: number; position: number }[] = [];
  readonly wallets: Wallet[];
  readonly curve: Curve;
  #lastTrapAt = -Infinity;
  #highestRow = 0;

  constructor(balances: number[], curve = mainCurve) {
    this.curve = curve;
    this.wallets = balances.map((cash) => ({
      cash,
      tokens: 0,
      spent: 0,
      hits: 0,
      misses: 0,
    }));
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
    return this.curve.positionAt(this.raised);
  }

  get price() {
    return this.curve.priceAt(this.raised);
  }

  get isDefeated() {
    return this.curve.target - this.raised < DUST;
  }

  tap(
    trader: number,
    row: number,
    column: number,
    amount = SMALLEST_TAP,
  ): TapResult {
    if (this.isDefeated || column < this.column) return "closed";
    if (!isTapAmount(amount)) return "bad-amount";
    const wallet = this.wallets[trader];
    if (wallet.cash < amount) return "no-cash";

    const isStrike = column === this.column && row === this.row;
    const tap: Tap = {
      trader,
      row,
      column,
      isTrap: !isStrike,
      status: "waiting",
      amount,
      minimum: this.curve.minimumTokens(row, feeAt(column)),
      spent: 0,
      tokens: 0,
      placedAt: this.elapsed,
      settledAt: Infinity,
    };
    wallet.cash -= amount;
    this.taps.push(tap);
    if (isStrike) this.#buy(tap);
    return isStrike ? "strike" : "trap";
  }

  cancelTraps(trader: number) {
    let returned = 0;
    for (let index = this.taps.length - 1; index >= 0; index--) {
      const tap = this.taps[index];
      if (tap.trader !== trader || tap.status !== "waiting") continue;
      returned += tap.amount;
      this.taps.splice(index, 1);
    }
    this.wallets[trader].cash += returned;
    return returned;
  }

  sell(trader: number, share = 1) {
    const wallet = this.wallets[trader];
    const tokens = wallet.tokens * share;
    if (this.isDefeated || tokens <= 0) return 0;
    const next = this.curve.raisedAfterSelling(this.raised, tokens);
    const received = (this.raised - next) * (1 - this.fee);
    this.raised = next;
    this.volume += received;
    wallet.tokens -= tokens;
    wallet.cash += received;
    this.lastSaleAt = this.elapsed;
    return received;
  }

  advance(seconds: number) {
    if (this.isDefeated) return;
    this.elapsed += seconds;
    this.#expireTraps();
    this.#fireNextTrap();
    const last = this.trail.at(-1);
    if (!last || this.elapsed - last.time >= TRAIL_INTERVAL) {
      this.trail.push({ time: this.elapsed, position: this.position });
    }
  }

  #expireTraps() {
    for (const tap of this.taps) {
      if (tap.status === "waiting" && tap.column < this.column) this.#miss(tap);
    }
  }

  #fireNextTrap() {
    const sinceLast = this.elapsed - this.#lastTrapAt;
    if (sinceLast < TRAP_INTERVAL) return;
    const trap = this.taps.find(
      (tap) =>
        tap.status === "waiting" &&
        tap.column === this.column &&
        tap.row === this.row,
    );
    if (!trap) {
      if (sinceLast > CHAIN_WINDOW) this.chain = 0;
      return;
    }
    this.chain = sinceLast > CHAIN_WINDOW ? 1 : this.chain + 1;
    this.bestChain = Math.max(this.bestChain, this.chain);
    this.#lastTrapAt = this.elapsed;
    this.#buy(trap);
  }

  #buy(tap: Tap) {
    const { next, spent, tokens } = this.curve.fill({
      raised: this.raised,
      fee: this.fee,
      amount: tap.amount,
      minimum: tap.minimum,
    });
    const wallet = this.wallets[tap.trader];
    wallet.cash += tap.amount - spent;
    wallet.spent += spent;
    this.volume += spent;
    wallet.tokens += tokens;
    wallet.hits += 1;
    this.raised = next;
    tap.spent = spent;
    tap.tokens = tokens;
    tap.status = "hit";
    tap.settledAt = this.elapsed;
    this.#recordBrokenRows();
  }

  #recordBrokenRows() {
    const reached = this.isDefeated ? this.row + 1 : this.row;
    for (let row = this.#highestRow; row < reached; row++) {
      if (isArmoured(row)) this.lastArmourBreakAt = this.elapsed;
    }
    this.#highestRow = Math.max(this.#highestRow, reached);
  }

  #miss(tap: Tap) {
    const wallet = this.wallets[tap.trader];
    wallet.cash += tap.amount;
    wallet.misses += 1;
    tap.status = "missed";
    tap.settledAt = this.elapsed;
  }
}

export type RaidView = Pick<
  Raid,
  | "curve" | "elapsed" | "raised" | "volume" | "chain" | "bestChain"
  | "lastSaleAt" | "lastArmourBreakAt" | "taps" | "trail" | "wallets"
  | "row" | "column" | "fee" | "position" | "price" | "isDefeated"
>;

export const secondsLeft = (elapsed: number, columns: number) =>
  Math.max(0, columns * COLUMN_SECONDS - elapsed);
