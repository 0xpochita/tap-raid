import { FEE_COLUMNS, columnAt, feeAt, firstOpenColumn } from "../domain/curve.ts";
import { exitValue, isReached, planExit } from "../domain/exit.ts";
import type { Exit } from "../domain/exit.ts";
import { LiveRaid } from "../domain/live-raid.ts";
import { isStake, solStakes } from "../domain/money.ts";
import { secondsLeft } from "../domain/raid.ts";
import type { Tap } from "../domain/raid.ts";
import { formatMoney } from "./format-money.ts";
import type { LiveRaidGateway, LiveRaidState, Refusal } from "./live-raid.ts";
import { PLAYER, avatarFor, moodOf, playerAvatar, shortenAddress } from "./raid-board.ts";
import type { RaidControls, RaidSnapshot, SaleOutcome } from "./raid-board.ts";
import { NOBODY, curveFor } from "./read-raid.ts";
import { SocialDesk } from "./social-desk.ts";
import { tradersIn } from "./social.ts";

const PUBLISH_INTERVAL = 0.1;
const NOTICE_SECONDS = 3;
const READ_EVERY = 1_300;
const BALANCE_EVERY = 12;
const FAILURES_BEFORE_NOTICE = 3;
const FEE_RESERVE = 0.005;
const EXIT_RETRY = 1_500;
const WHOLE_COIN = 1;

const formatSol = (amount: number) => formatMoney(amount, solStakes.unit);

export const refusals: Record<Refusal, string> = {
  moved: "The price left that box. Nothing spent",
  late: "That column just closed. Nothing spent",
  price: "The price moved too much. Nothing spent",
  "no-cash": "Not enough SOL for that tap",
  over: "Krampus is already down",
  nothing: "Nothing to sell yet",
  failed: "Solana did not take that. Nothing spent",
  busy: "Solana is busy. Try again soon",
  cancelled: "You did not approve it. Nothing spent",
  unconfirmed: "No confirmation yet. Check your balance before you try again",
};

export class LiveRaidSession implements RaidControls {
  readonly raid: LiveRaid;
  #state: LiveRaidState;
  #gateway: LiveRaidGateway;
  #desk: SocialDesk;
  #balance = 0;
  #firing = new Set<Tap>();
  #choice: number;
  #size = solStakes.smallest;
  #hasTapped = false;
  #isWatching: boolean;
  #notice = "";
  #noticeLeft = 0;
  #sincePublish = 0;
  #receipt: string | null = null;
  #exit: Exit | null = null;
  #isAiming = false;
  #isLeaving = false;
  #listeners = new Set<() => void>();
  #snapshot: RaidSnapshot;

  constructor(gateway: LiveRaidGateway, state: LiveRaidState, player: string | null, choice: number) {
    this.#choice = choice;
    this.#isWatching = player === null;
    this.#gateway = gateway;
    this.#state = state;
    this.raid = new LiveRaid(curveFor(state), player ?? NOBODY);
    this.#desk = new SocialDesk({
      nameOf: (trader) => this.nameOf(trader),
      addressOf: (trader) => this.raid.traders[trader],
      avatarOf: (trader) => this.avatarOf(trader),
    });
    this.#absorb(state);
    this.#snapshot = this.#describe();
  }

  subscribe = (listener: () => void) => {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  };

  getSnapshot = () => this.#snapshot;

  getState = () => this.#state;

  get mood() {
    return moodOf(this.raid);
  }

  get picture() {
    return this.#state.picture;
  }

  get stake() {
    return this.#size;
  }

  get dollarsPerSol() {
    return this.#state.dollarsPerSol;
  }

  get isAiming() {
    return this.#isAiming;
  }

  get exit() {
    return this.#exit;
  }

  nameOf = (trader: number) =>
    trader === PLAYER ? "You" : shortenAddress(this.raid.traders[trader]);

  saleAt = (row: number) => {
    const { raid } = this;
    const exit = planExit(row, raid.row);
    if (!exit || !this.#hasCoins()) return null;
    return this.#outcomeOf(exitValue(raid.curve, exit, raid.wallets[PLAYER].tokens, raid.fee));
  };

  isSpotlit = (trader: number) => this.#desk.isFollowing(trader);

  avatarOf = (trader: number) =>
    trader === PLAYER
      ? playerAvatar(this.#choice)
      : avatarFor(this.raid.traders[trader]);

  start() {
    let isRunning = true;
    const loop = async () => {
      let failures = 0;
      for (let round = 0; isRunning; round++) {
        try {
          if (round % BALANCE_EVERY === 0) await this.refreshBalance();
          await this.refresh();
          failures = 0;
        } catch {
          failures += 1;
          if (failures === FAILURES_BEFORE_NOTICE) {
            this.#announce("Solana is slow to answer. Still trying");
          }
        }
        await new Promise((resolve) => setTimeout(resolve, READ_EVERY));
      }
    };
    void loop();
    return () => {
      isRunning = false;
    };
  }

  async refresh() {
    this.#absorb(await this.#gateway.read(this.#state.pool));
    this.#publish();
  }

  async refreshBalance() {
    if (this.#isWatching) return;
    this.#balance = await this.#gateway.balance();
    this.#publish();
  }

  advance(seconds: number) {
    this.#noticeLeft -= seconds;
    this.raid.advance(seconds);
    this.#settleTraps();
    this.#watchExit();
    this.#sincePublish += seconds;
    if (this.#sincePublish >= PUBLISH_INTERVAL) this.#publish();
  }

  tap(row: number, column: number) {
    if (this.#isAiming) return this.#setExit(row);
    const placed = this.#traps().filter(
      (trap) => trap.row === row && trap.column === column && trap.touchedAt === Infinity,
    );
    if (placed.length > 0) {
      for (const trap of placed) this.#remove(trap);
      return this.#announce(`Trap removed. ${formatSol(this.#sum(placed))} is back`);
    }
    if (column < firstOpenColumn(this.raid.elapsed)) {
      return this.#announce("Too close to Santa. Tap a box further ahead, or strike");
    }
    this.#place(row, column);
  }

  strike() {
    this.#place(this.raid.row, this.raid.column);
  }

  #place(row: number, column: number) {
    const { raid } = this;
    const amount = this.#size;
    if (raid.isDefeated) return this.#announce(refusals.over);
    if (this.#isWatching) return this.#announce("Login to tap this box");
    if (!isStake(amount, solStakes)) {
      return this.#announce(`Use ${solStakes.smallest} to ${formatSol(solStakes.largest)} per tap`);
    }
    if (this.#cash() < amount) return this.#announce(refusals["no-cash"]);
    const isStrike = row === raid.row && column === raid.column;
    const tap: Tap = {
      trader: PLAYER,
      row,
      column,
      isTrap: !isStrike,
      status: "waiting",
      amount,
      minimum: raid.curve.minimumTokens(row, feeAt(column)),
      spent: 0,
      tokens: 0,
      placedAt: raid.elapsed,
      touchedAt: Infinity,
      settledAt: Infinity,
    };
    raid.taps.push(tap);
    this.#hasTapped = true;
    if (isStrike) void this.#fire(tap);
    const worth = formatSol(amount * raid.curve.multipleIfWon(row, feeAt(column)));
    this.#announce(
      isStrike
        ? `Strike sent. ${formatSol(amount)} becomes ${worth} if the boss falls`
        : `Trap set. ${formatSol(amount)} becomes ${worth} if the boss falls. Tap it again to cancel`,
    );
  }

  cancelTraps() {
    const traps = this.#traps();
    const returned = this.#sum(traps);
    for (const tap of traps) this.#remove(tap);
    this.#announce(`${formatSol(returned)} returned from your traps`);
  }

  aim() {
    if (!this.#isAiming && !this.#hasCoins()) return this.#announce("Buy some coins first");
    this.#isAiming = !this.#isAiming;
    this.#publish();
  }

  removeExit() {
    this.#exit = null;
    this.#announce("Auto sell removed. You keep your coins");
  }

  fund() {
    this.#announce("Asking for test SOL...");
    void this.#askFunds();
  }

  sellAll() {
    this.#announce("Selling everything...");
    void this.#sell();
  }

  chooseSize(size: number) {
    this.#size = size;
    this.#publish();
  }

  openRaiders() {
    this.#openList(
      "Arena ranking",
      this.raid.wallets.flatMap(({ hits }, trader) => (hits > 0 ? [trader] : [])),
      "Nobody has hit a box yet",
    );
  }

  openBox(row: number, column: number) {
    this.#openList(
      `Bought in row ${row + 1}`,
      tradersIn(this.raid, row, column).filter((trader) => trader !== PLAYER),
      "That box is already in the past",
    );
  }

  openRaider(trader: number) {
    this.#desk.toggleRaider(trader);
    this.#publish();
  }

  closeRaider() {
    this.#desk.back();
    this.#publish();
  }

  closeSocial() {
    this.#desk.close();
    this.#publish();
  }

  toggleFollow(trader: number) {
    this.#announce(this.#desk.toggleFollow(trader));
  }

  #openList(title: string, traders: number[], whenEmpty: string) {
    if (this.#desk.openList(this.raid, title, traders)) this.#publish();
    else this.#announce(whenEmpty);
  }

  #absorb(state: LiveRaidState) {
    this.#state = state;
    const end = state.finishedAt ?? state.now;
    this.raid.sync(end - state.startedAt);
    const fresh = this.raid.absorb(state.swaps, state.startedAt);
    const isKnownBalance = this.#balance > 0;
    for (const swap of fresh) {
      const [oldest] = this.#firing;
      if (swap.trader !== this.raid.traders[PLAYER]) continue;
      if (isKnownBalance) this.#balance += swap.isBuy ? -swap.spent : swap.spent;
      if (!swap.isBuy || !oldest) continue;
      this.#remove(oldest);
    }
    this.raid.settle(state.raised);
  }

  #waiting = () =>
    this.raid.taps.filter((tap) => tap.trader === PLAYER && tap.status === "waiting");

  #traps = () => this.#waiting().filter((tap) => !this.#firing.has(tap));

  #sum = (taps: Tap[]) => taps.reduce((total, { amount }) => total + amount, 0);

  #cash = () => Math.max(0, this.#balance - FEE_RESERVE - this.#sum(this.#waiting()));

  #remove(tap: Tap) {
    this.#firing.delete(tap);
    const index = this.raid.taps.indexOf(tap);
    if (index >= 0) this.raid.taps.splice(index, 1);
  }

  #settleTraps() {
    const { raid } = this;
    for (const tap of this.#traps()) {
      if (raid.isDefeated || tap.column < raid.column) this.#miss(tap);
      else if (tap.column === raid.column && tap.row === raid.row) void this.#fire(tap);
    }
  }

  #hasCoins = () => this.raid.wallets[PLAYER].tokens >= WHOLE_COIN;

  #outcomeOf(value: number): SaleOutcome {
    const { cost } = this.raid.wallets[PLAYER];
    const gain = value - cost;
    return { value, gain, share: cost > 0 ? gain / cost : 0 };
  }

  #setExit(row: number) {
    const exit = planExit(row, this.raid.row);
    if (!exit) return this.#announce("Santa is in that row now. Pick another one, or press Sell");
    this.#exit = exit;
    this.#isAiming = false;
    this.#announce(`Auto sell set in row ${row + 1}. Keep this page open`);
  }

  #watchExit() {
    if (this.#isAiming && (this.raid.isDefeated || !this.#hasCoins())) this.#isAiming = false;
    if (!this.#exit || this.#isLeaving) return;
    if (this.raid.isDefeated || !this.#hasCoins()) this.#exit = null;
    else if (isReached(this.#exit, this.raid.row)) void this.#leave();
  }

  async #leave() {
    this.#isLeaving = true;
    this.#announce("Santa reached your target. Selling...");
    try {
      const outcome = await this.#gateway.sell(this.#state.pool);
      if (outcome.status === "done") {
        this.#exit = null;
        this.#announce("Sold at your target", outcome.signature);
        this.#catchUp();
      } else if (outcome.reason === "price" || outcome.reason === "busy") {
        this.#announce("The price moved. Trying your auto sell again");
        await new Promise((resolve) => setTimeout(resolve, EXIT_RETRY));
      } else {
        this.#exit = null;
        this.#announce(refusals[outcome.reason]);
      }
    } catch {
      this.#exit = null;
      this.#announce("No answer from Solana. Your auto sell is off, check your coins");
    } finally {
      this.#isLeaving = false;
    }
  }

  #miss(tap: Tap) {
    if (tap.status !== "waiting") return;
    this.#firing.delete(tap);
    tap.status = "missed";
    tap.settledAt = this.raid.elapsed;
    this.raid.wallets[PLAYER].misses += 1;
  }

  #catchUp() {
    this.refresh().catch((error: unknown) =>
      console.warn("The board catches up on its next read", error),
    );
  }

  async #fire(tap: Tap) {
    this.#firing.add(tap);
    const { row, column, amount, isTrap } = tap;
    try {
      const outcome = await this.#gateway.tap(this.#state.pool, {
        row, column, amount, isStrike: !isTrap,
      });
      if (outcome.status === "refused") {
        this.#miss(tap);
        this.#announce(refusals[outcome.reason]);
        return;
      }
      this.#announce("Hit! Confirmed on Solana", outcome.signature);
      this.#catchUp();
    } catch {
      this.#miss(tap);
      this.#announce("No answer from Solana. Check your balance before you tap again");
      await this.refreshBalance().catch(() => this.#announce(refusals.busy));
    }
  }

  async #askFunds() {
    try {
      const outcome = await this.#gateway.fund();
      await this.refreshBalance();
      if (outcome.status === "done") this.#announce("Test SOL arrived. Tap away", outcome.signature);
      else {
        const hasEnough = outcome.reason === "nothing";
        this.#announce(
          hasEnough ? "You still have SOL. Pick a smaller amount" : refusals[outcome.reason],
        );
      }
    } catch {
      this.#announce(refusals.busy);
    }
  }

  async #sell() {
    try {
      const outcome = await this.#gateway.sell(this.#state.pool);
      if (outcome.status === "refused") {
        this.#announce(refusals[outcome.reason]);
        return;
      }
      this.#announce("Sold everything. The boss heals", outcome.signature);
      this.#catchUp();
    } catch {
      this.#announce("No answer from Solana. Check your balance before you sell again");
    }
  }

  #announce(text: string, signature?: string) {
    this.#receipt = signature ? this.#gateway.explore("tx", signature) : null;
    this.#notice = text;
    this.#noticeLeft = NOTICE_SECONDS;
    this.#publish();
  }

  #publish() {
    this.#sincePublish = 0;
    this.#snapshot = this.#describe();
    for (const listener of this.#listeners) listener();
  }

  #sale() {
    const { raid } = this;
    const { tokens } = raid.wallets[PLAYER];
    return this.#outcomeOf(
      raid.isDefeated
        ? raid.curve.valueAfterWin(tokens)
        : raid.curve.saleValue(raid.raised, tokens, raid.fee),
    );
  }

  #describeExit() {
    const { raid } = this;
    if (!this.#exit) return null;
    const value = exitValue(raid.curve, this.#exit, raid.wallets[PLAYER].tokens, raid.fee);
    return { ...this.#exit, ...this.#outcomeOf(value) };
  }

  #describe(): RaidSnapshot {
    const { raid } = this;
    const wallet = { ...raid.wallets[PLAYER], cash: this.#cash() };
    return {
      mood: this.mood,
      health: 1 - raid.raised / raid.curve.target,
      row: raid.row + 1,
      fee: feeAt(columnAt(raid.elapsed)),
      secondsLeft: secondsLeft(raid.elapsed, FEE_COLUMNS),
      strikeMultiple: raid.curve.multipleIfWon(raid.row, raid.fee),
      chain: raid.chain,
      elapsed: raid.elapsed,
      raiders: raid.wallets.filter(({ hits }) => hits > 0).length,
      size: this.#size,
      inTraps: this.#sum(this.#traps()),
      wallet: { ...wallet, value: wallet.tokens * raid.price, sale: this.#sale() },
      exit: this.#describeExit(),
      isAiming: this.#isAiming,
      avatar: this.avatarOf(PLAYER),
      hasTapped: this.#hasTapped,
      notice: this.#noticeLeft > 0 ? this.#notice : "",
      receipt: this.#noticeLeft > 0 ? this.#receipt : null,
      social: this.#desk.describe(raid),
    };
  }
}
