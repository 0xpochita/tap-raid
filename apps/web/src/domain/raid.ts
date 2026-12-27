import {
  COLUMN_SECONDS,
  TARGET_USD,
  columnAt,
  feeAt,
  isArmoured,
  minimumTokens,
  positionAt,
  priceAt,
  raisedAfterSelling,
  rowAt,
  rowEnd,
  tokensBetween,
} from "./curve.ts";

export const tapSizes = [1, 2, 5, 10, 25];
export const SMALLEST_TAP = 1;
export const LARGEST_TAP = 100;

const WRITTEN_AMOUNT = /^\$?(\d+(?:[.,]\d{1,2})?)$/;

export const isTapAmount = (amount: number) =>
  amount >= SMALLEST_TAP && amount <= LARGEST_TAP;

export function readTapAmount(text: string) {
  const written = WRITTEN_AMOUNT.exec(text.trim())?.[1];
  const amount = Number(written?.replace(",", "."));
  return isTapAmount(amount) ? amount : null;
}

const TRAP_INTERVAL = 0.12;
const CHAIN_WINDOW = 0.6;
const TRAIL_INTERVAL = 0.1;
const DUST_USD = 1e-6;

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
  #lastTrapAt = -Infinity;
  #highestRow = 0;

  constructor(balances: number[]) {
    this.wallets = balances.map((cash) => ({
      cash,
      tokens: 0,
      spent: 0,
      hits: 0,
      misses: 0,
    }));
  }

  get row() {
    return rowAt(this.raised);
  }

  get column() {
    return columnAt(this.elapsed);
  }

  get fee() {
    return feeAt(this.column);
  }

  get position() {
    return positionAt(this.raised);
  }

  get price() {
    return priceAt(this.raised);
  }

  get isDefeated() {
    return TARGET_USD - this.raised < DUST_USD;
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
      minimum: minimumTokens(row, feeAt(column)),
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
    const next = raisedAfterSelling(this.raised, tokens);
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
    const { next, spent, tokens } = this.#fill(tap);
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

  #fill({ amount, minimum }: Tap) {
    const fillUpTo = (next: number) => ({
      next,
      spent: Math.min(amount, (next - this.raised) / (1 - this.fee)),
      tokens: tokensBetween(this.raised, next),
    });
    const full = fillUpTo(Math.min(TARGET_USD, this.raised + amount * (1 - this.fee)));
    const keepsMinimum = full.tokens >= minimum * full.spent;
    return keepsMinimum ? full : fillUpTo(rowEnd(this.row));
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

export const secondsLeft = (elapsed: number, columns: number) =>
  Math.max(0, columns * COLUMN_SECONDS - elapsed);
