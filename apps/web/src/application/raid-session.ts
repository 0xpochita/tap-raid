import { FEE_COLUMNS, ROWS } from "../domain/curve.ts";
import { LARGEST_TAP, Raid, SMALLEST_TAP, secondsLeft } from "../domain/raid.ts";
import type { RaidView, Tap, TapResult } from "../domain/raid.ts";
import { formatAmount, formatRaid } from "./format-raid.ts";
import { LOT, PLAY_TOKEN } from "../domain/play-token.ts";
import { CROWD_SIZE, Crowd, seededRandom } from "./crowd.ts";
import { PLAYER, raiderName } from "./raiders.ts";
import { byAccuracy, describeProfile, describeRaider, tradersIn } from "./social.ts";
import type { SocialView } from "./social.ts";

export { PLAYER };
export const PLAYER_AVATARS = 8;

export const playerAvatar = (choice: number) => CROWD_SIZE + choice;

export const COPY_LIMIT = 5;

const BOT_CASH = 6_000;
export const SIMULATION_STEP = 0.05;
const PUBLISH_INTERVAL = 0.1;
const NOTICE_SECONDS = 2;
const RESTART_SECONDS = 10;
const REACTION_SECONDS = 1.6;
const FINAL_ROWS = 3;
const SMALLEST_CHANGE = 0.5;

export type BossMood =
  | "taunting"
  | "healing"
  | "cracked"
  | "furious"
  | "defeated";

const refusals = {
  "no-cash": `Not enough ${PLAY_TOKEN}. Pick less, sell or buy more`,
  closed: "That box is already in the past",
  "bad-amount": `Use ${SMALLEST_TAP} to ${formatRaid(LARGEST_TAP)} per tap`,
};

function describeTap(result: TapResult, { amount, spent }: Pick<Tap, "amount" | "spent">) {
  if (result === "trap") return `Trap set with ${formatRaid(amount)}. Miss = no purchase`;
  if (result !== "strike") return refusals[result];
  const returned = amount - spent;
  return returned < SMALLEST_CHANGE
    ? `Strike! ${formatRaid(amount)} spent`
    : `Row full. ${formatRaid(spent)} spent, ${formatAmount(returned)} came back`;
}

export class RaidSession {
  raid: Raid;
  #choice = 0;
  #size = SMALLEST_TAP;
  #crowd: Crowd;
  #listeners = new Set<() => void>();
  #notice = "";
  #noticeLeft = 0;
  #sincePublish = 0;
  #restartIn = RESTART_SECONDS;
  #hasTapped = false;
  #seed: number;
  #view: SocialView | null = null;
  #following = new Set<number>();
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
    this.#announce(`${formatRaid(this.raid.cancelTraps(PLAYER))} returned from your traps`);
  }

  strike() {
    this.tap(this.raid.row, this.raid.column);
  }

  sellAll() {
    const received = this.raid.sell(PLAYER);
    this.#announce(
      received > 0
        ? `Sold for ${formatRaid(received)}. The boss heals`
        : "Nothing to sell yet",
    );
  }

  get held() {
    return this.raid.wallets[PLAYER].cash + this.#inTraps();
  }

  deposit(raid: number) {
    this.raid.wallets[PLAYER].cash += raid;
    this.#publish();
  }

  openRaiders() {
    this.#openList("Raiders", this.raid.wallets.map((_, trader) => trader));
  }

  openBox(row: number, column: number) {
    this.#openList(`Bought in row ${row + 1}`, tradersIn(this.raid, row, column));
  }

  openRaider(trader: number) {
    const view = this.#view;
    const isOpen = view?.kind === "raider" && view.trader === trader;
    if (isOpen) this.closeRaider();
    else this.#show({ kind: "raider", trader, from: view });
  }

  showRaider(trader: number) {
    this.#show({ kind: "raider", trader, from: null });
  }

  closeRaider() {
    this.#show(this.#view?.kind === "raider" ? this.#view.from : null);
  }

  closeSocial() {
    this.#show(null);
  }

  isSpotlit = (trader: number) =>
    this.#following.has(trader) || this.#copying?.trader === trader;

  toggleFollow(trader: number) {
    const isFollowing = this.#following.delete(trader);
    if (!isFollowing) this.#following.add(trader);
    this.#announce(`${isFollowing ? "Unfollowed" : "Following"} ${raiderName(trader)}`);
  }

  startCopying(trader: number) {
    this.#copying = { trader, left: COPY_LIMIT, seen: new WeakSet(this.raid.taps) };
    this.#view = null;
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
    this.#view = null;
    this.#publish();
  }

  #openList(title: string, traders: number[]) {
    const others = traders.filter((trader) => trader !== PLAYER);
    if (others.length === 0) {
      this.#announce(refusals.closed);
      return;
    }
    const ordered = others
      .map((trader) => describeRaider(this.raid, trader))
      .sort(
        (a, b) =>
          Number(this.#following.has(b.trader)) - Number(this.#following.has(a.trader)) ||
          byAccuracy(a, b),
      )
      .map(({ trader }) => trader);
    this.#show({ kind: "list", title, traders: ordered });
  }

  #show(view: SocialView | null) {
    this.#view = view;
    this.#publish();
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
        this.#announce(`Copying stopped: no ${PLAY_TOKEN} left`);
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
    const view = this.#view;
    const { raid } = this;
    const copying = this.#copying;
    const follows = (trader: number) => this.#following.has(trader);
    return {
      copying: copying && { name: raiderName(copying.trader), left: copying.left },
      raiders:
        view?.kind === "list"
          ? {
              title: view.title,
              people: view.traders.map((trader) => ({
                ...describeRaider(raid, trader),
                avatar: this.avatarOf(trader),
                isFollowing: follows(trader),
              })),
            }
          : null,
      profile:
        view?.kind === "raider"
          ? {
              ...describeProfile(raid, view.trader, ROWS),
              avatar: this.avatarOf(view.trader),
              isPlayer: view.trader === PLAYER,
              hasList: view.from !== null,
              avatarChoices: Array.from(
                { length: PLAYER_AVATARS },
                (_, choice) => playerAvatar(choice),
              ),
              isFollowing: follows(view.trader),
              isCopying: copying?.trader === view.trader,
            }
          : null,
    };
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
      strikeMinimum: raid.curve.minimumTokens(raid.row, raid.fee) * LOT,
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
  | "subscribe" | "getSnapshot" | "avatarOf" | "isSpotlit" | "advance"
  | "tap" | "strike" | "sellAll" | "cancelTraps" | "chooseSize" | "chooseAvatar"
  | "openRaiders" | "openBox" | "openRaider" | "closeRaider" | "closeSocial"
  | "toggleFollow" | "startCopying" | "stopCopying"
> & { readonly raid: RaidView };

export type RaidSnapshot = ReturnType<RaidSession["getSnapshot"]>;
