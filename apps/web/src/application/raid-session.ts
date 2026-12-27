import { FEE_COLUMNS, ROWS } from "../domain/curve.ts";
import { Raid, secondsLeft } from "../domain/raid.ts";
import type { RaidView, Tap, TapResult } from "../domain/raid.ts";
import { dollarStakes } from "../domain/money.ts";
import { formatMoney } from "./format-money.ts";
import { CROWD_SIZE, Crowd, seededRandom } from "./crowd.ts";
import { PLAYER, raiderName } from "./raiders.ts";
import { SocialDesk } from "./social-desk.ts";
import { bots, tradersIn } from "./social.ts";

export { PLAYER };
export const PLAYER_AVATARS = 8;

export const playerAvatar = (choice: number) => CROWD_SIZE + choice;

export const COPY_LIMIT = 5;

const BOT_CASH = 60;
export const SIMULATION_STEP = 0.05;
const PUBLISH_INTERVAL = 0.1;
const NOTICE_SECONDS = 2;
const RESTART_SECONDS = 10;
const REACTION_SECONDS = 1.6;
const FINAL_ROWS = 3;
const SMALLEST_CHANGE = 0.005;
const UNIT = dollarStakes.unit;

export type BossMood =
  | "taunting"
  | "healing"
  | "cracked"
  | "furious"
  | "defeated";

const refusals = {
  "no-cash": "Not enough test money. Pick less, sell or get more",
  closed: "That box is already in the past",
  "bad-amount": `Use $${dollarStakes.smallest} to $${dollarStakes.largest} per tap`,
};

function describeTap(result: TapResult, { amount, spent }: Pick<Tap, "amount" | "spent">) {
  if (result === "trap") return `${formatMoney(amount, UNIT)} trap set. Miss = no purchase`;
  if (result !== "strike") return refusals[result];
  const returned = amount - spent;
  return returned < SMALLEST_CHANGE
    ? `Strike! ${formatMoney(amount, UNIT)} bought`
    : `Row full. ${formatMoney(spent, UNIT)} bought, ${formatMoney(returned, UNIT)} came back`;
}

export class RaidSession {
  readonly areBots: boolean = true;
  raid: Raid;
  #choice = 0;
  #size = dollarStakes.smallest;
  #crowd: Crowd;
  #listeners = new Set<() => void>();
  #notice = "";
  #noticeLeft = 0;
  #sincePublish = 0;
  #restartIn = RESTART_SECONDS;
  #hasTapped = false;
  #seed: number;
  #desk = new SocialDesk(bots);
  #copying: { trader: number; left: number; seen: WeakSet<Tap> } | null = null;
  #snapshot;

  constructor(seed: number, warmUpSeconds: number) {
    this.#seed = seed;
    this.raid = this.#createRaid();
    this.#crowd = new Crowd(seededRandom(seed), PLAYER + 1);
    for (let time = 0; time < warmUpSeconds && !this.raid.isDefeated; time += SIMULATION_STEP) {
      this.#crowd.act(this.raid, SIMULATION_STEP);
      this.raid.advance(SIMULATION_STEP);
    }
    this.#snapshot = this.#describe();
  }

  subscribe = (listener: () => void) => {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  };

  getSnapshot = () => this.#snapshot;

  avatarOf = (trader: number) =>
    trader === PLAYER ? playerAvatar(this.#choice) : trader - 1;

  advance(seconds: number) {
    this.#noticeLeft -= seconds;
    if (this.raid.isDefeated) {
      this.#restartIn -= seconds;
      if (this.#restartIn <= 0) this.restart();
    } else {
      this.#crowd.act(this.raid, seconds);
      this.#copyNewTaps();
      this.raid.advance(seconds);
    }
    this.#sincePublish += seconds;
    if (this.#sincePublish >= PUBLISH_INTERVAL) this.#publish();
  }

  tap(row: number, column: number) {
    const amount = this.#size;
    const result = this.raid.tap(PLAYER, row, column, amount);
    const isPlaced = result === "strike" || result === "trap";
    if (isPlaced) this.#hasTapped = true;
    const placed = isPlaced ? this.raid.taps.at(-1) : undefined;
    this.#announce(describeTap(result, placed ?? { amount, spent: 0 }));
  }

  chooseSize(size: number) {
    this.#size = size;
    this.#publish();
  }

  cancelTraps() {
    const returned = this.raid.cancelTraps(PLAYER);
    if (returned === 0) return;
    this.#announce(`${formatMoney(returned, UNIT)} returned from your traps`);
  }

  strike() {
    this.tap(this.raid.row, this.raid.column);
  }

  sellAll() {
    const received = this.raid.sell(PLAYER);
    this.#announce(
      received > 0
        ? `Sold for ${formatMoney(received, UNIT)}. The boss heals`
        : "Nothing to sell yet",
    );
  }

  get held() {
    return this.raid.wallets[PLAYER].cash + this.#inTraps();
  }

  deposit(amount: number) {
    this.raid.wallets[PLAYER].cash += amount;
    this.#publish();
  }

  openRaiders() {
    this.#openList("Raiders", this.raid.wallets.map((_, trader) => trader));
  }

  openBox(row: number, column: number) {
    this.#openList(`Bought in row ${row + 1}`, tradersIn(this.raid, row, column));
  }

  openRaider(trader: number) {
    this.#desk.toggleRaider(trader);
    this.#publish();
  }

  showRaider(trader: number) {
    this.#desk.showRaider(trader);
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

  isSpotlit = (trader: number) =>
    this.#desk.isFollowing(trader) || this.#copying?.trader === trader;

  toggleFollow(trader: number) {
    this.#announce(this.#desk.toggleFollow(trader));
  }

  startCopying(trader: number) {
    this.#copying = { trader, left: COPY_LIMIT, seen: new WeakSet(this.raid.taps) };
    this.#desk.close();
    this.#announce(`Copying ${raiderName(trader)}`);
  }

  stopCopying() {
    this.#copying = null;
    this.#announce("Stopped copying");
  }

  chooseAvatar(choice: number) {
    this.#choice = choice;
    this.#publish();
  }

  restart() {
    this.#seed += 1;
    this.raid = this.#createRaid(this.held);
    this.#crowd = new Crowd(seededRandom(this.#seed), PLAYER + 1);
    this.#restartIn = RESTART_SECONDS;
    this.#copying = null;
    this.#desk.close();
    this.#publish();
  }

  #openList(title: string, traders: number[]) {
    if (this.#desk.openList(this.raid, title, traders)) this.#publish();
    else this.#announce(refusals.closed);
  }

  #copyNewTaps() {
    const copying = this.#copying;
    if (!copying) return;
    const { trader, seen } = copying;
    for (const tap of this.raid.taps.filter((tap) => tap.trader === trader)) {
      if (seen.has(tap)) continue;
      seen.add(tap);
      const isOwnBox = this.raid.taps.some(
        ({ trader, status, row, column }) =>
          trader === PLAYER &&
          status === "waiting" &&
          row === tap.row &&
          column === tap.column,
      );
      if (isOwnBox) continue;
      const result = this.raid.tap(PLAYER, tap.row, tap.column);
      if (result === "no-cash") {
        this.#copying = null;
        this.#announce("Copying stopped: no test money left");
        return;
      }
      if (result === "closed") continue;
      this.#hasTapped = true;
      copying.left -= 1;
      this.#announce(`Copied ${raiderName(trader)} on row ${tap.row + 1}`);
      if (copying.left === 0) {
        this.#copying = null;
        return;
      }
    }
  }

  #describeSocial() {
    return this.#desk.describe({
      raid: this.raid,
      avatarOf: this.avatarOf,
      avatarChoices: Array.from({ length: PLAYER_AVATARS }, (_, choice) => playerAvatar(choice)),
      copying: this.#copying,
    });
  }

  #createRaid(balance = 0) {
    return new Raid([balance, ...Array<number>(CROWD_SIZE).fill(BOT_CASH)]);
  }

  #announce(text: string) {
    this.#notice = text;
    this.#noticeLeft = NOTICE_SECONDS;
    this.#publish();
  }

  #publish() {
    this.#sincePublish = 0;
    this.#snapshot = this.#describe();
    for (const listener of this.#listeners) listener();
  }

  #inTraps() {
    return this.raid.taps.reduce(
      (total, tap) =>
        total + (tap.trader === PLAYER && tap.status === "waiting" ? tap.amount : 0),
      0,
    );
  }

  #mood(): BossMood {
    const { raid } = this;
    if (raid.isDefeated) return "defeated";
    if (raid.elapsed - raid.lastArmourBreakAt < REACTION_SECONDS) return "cracked";
    if (raid.elapsed - raid.lastSaleAt < REACTION_SECONDS) return "healing";
    return raid.row >= ROWS - FINAL_ROWS ? "furious" : "taunting";
  }

  #describe() {
    const { raid } = this;
    const wallet = raid.wallets[PLAYER];
    return {
      mood: this.#mood(),
      health: 1 - raid.raised / raid.curve.target,
      row: raid.row + 1,
      fee: raid.fee,
      secondsLeft: secondsLeft(raid.elapsed, FEE_COLUMNS),
      strikeMinimum: raid.curve.minimumTokens(raid.row, raid.fee) * raid.curve.stakes.lot,
      chain: raid.chain,
      bestChain: raid.bestChain,
      size: this.#size,
      inTraps: this.#inTraps(),
      wallet: { ...wallet, value: wallet.tokens * raid.price },
      avatar: this.avatarOf(PLAYER),
      hasTapped: this.#hasTapped,
      notice: this.#noticeLeft > 0 ? this.#notice : "",
      restartIn: Math.ceil(this.#restartIn),
      social: this.#describeSocial(),
    };
  }
}

export type RaidControls = Pick<
  RaidSession,
  | "areBots" | "subscribe" | "getSnapshot" | "avatarOf" | "isSpotlit" | "advance"
  | "tap" | "strike" | "sellAll" | "cancelTraps" | "chooseSize" | "chooseAvatar"
  | "openRaiders" | "openBox" | "openRaider" | "closeRaider" | "closeSocial"
  | "toggleFollow" | "startCopying" | "stopCopying"
> & { readonly raid: RaidView };

export type RaidSnapshot = ReturnType<RaidSession["getSnapshot"]>;
