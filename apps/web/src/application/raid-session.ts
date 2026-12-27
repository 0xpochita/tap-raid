import { FEE_COLUMNS, ROWS, TARGET_USD, minimumTokens } from "../domain/curve.ts";
import { Raid, secondsLeft } from "../domain/raid.ts";
import type { TapResult } from "../domain/raid.ts";
import { CROWD_SIZE, Crowd, seededRandom } from "./crowd.ts";

export const PLAYER = 0;
const PLAYER_AVATARS = 8;

const PLAYER_CASH = 20;
const BOT_CASH = 60;
const WARM_UP_SECONDS = 14;
const WARM_UP_STEP = 0.05;
const PUBLISH_INTERVAL = 0.1;
const NOTICE_SECONDS = 2;
const RESTART_SECONDS = 10;
const REACTION_SECONDS = 1.6;
const FINAL_ROWS = 3;

export type BossMood =
  | "taunting"
  | "healing"
  | "cracked"
  | "furious"
  | "defeated";

const notices: Record<TapResult, string> = {
  strike: "Strike! $1 bought",
  trap: "Trap set. Miss = no purchase",
  cancelled: "Trap cancelled, $1 returned",
  "no-cash": "No test dollars left. Sell or top up",
  closed: "That box is already in the past",
};

export class RaidSession {
  raid: Raid;
  #choice = 0;
  #crowd: Crowd;
  #listeners = new Set<() => void>();
  #notice = "";
  #noticeLeft = 0;
  #sincePublish = 0;
  #restartIn = RESTART_SECONDS;
  #hasTapped = false;
  #seed: number;
  #snapshot;

  constructor(seed: number) {
    this.#seed = seed;
    this.raid = this.#createRaid();
    this.#crowd = new Crowd(seededRandom(seed), PLAYER + 1);
    for (let time = 0; time < WARM_UP_SECONDS; time += WARM_UP_STEP) {
      this.#crowd.act(this.raid, WARM_UP_STEP);
      this.raid.advance(WARM_UP_STEP);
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
    trader === PLAYER ? CROWD_SIZE + this.#choice : trader - 1;

  advance(seconds: number) {
    this.#noticeLeft -= seconds;
    if (this.raid.isDefeated) {
      this.#restartIn -= seconds;
      if (this.#restartIn <= 0) this.restart();
    } else {
      this.#crowd.act(this.raid, seconds);
      this.raid.advance(seconds);
    }
    this.#sincePublish += seconds;
    if (this.#sincePublish >= PUBLISH_INTERVAL) this.#publish();
  }

  tap(row: number, column: number) {
    const result = this.raid.tap(PLAYER, row, column);
    if (result === "strike" || result === "trap") this.#hasTapped = true;
    this.#announce(notices[result]);
  }

  strike() {
    this.tap(this.raid.row, this.raid.column);
  }

  sellAll() {
    const received = this.raid.sell(PLAYER);
    this.#announce(
      received > 0
        ? `Sold for $${received.toFixed(2)}. The boss heals`
        : "Nothing to sell yet",
    );
  }

  topUp() {
    this.raid.wallets[PLAYER].cash += PLAYER_CASH;
    this.#announce(`+$${PLAYER_CASH} test dollars`);
  }

  changeAvatar() {
    this.#choice = (this.#choice + 1) % PLAYER_AVATARS;
    this.#publish();
  }

  restart() {
    this.#seed += 1;
    this.raid = this.#createRaid();
    this.#crowd = new Crowd(seededRandom(this.#seed), PLAYER + 1);
    this.#restartIn = RESTART_SECONDS;
    this.#publish();
  }

  #createRaid() {
    return new Raid([PLAYER_CASH, ...Array<number>(CROWD_SIZE).fill(BOT_CASH)]);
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
      health: 1 - raid.raised / TARGET_USD,
      row: raid.row + 1,
      fee: raid.fee,
      secondsLeft: secondsLeft(raid.elapsed, FEE_COLUMNS),
      strikeMinimum: minimumTokens(raid.row, raid.fee),
      chain: raid.chain,
      bestChain: raid.bestChain,
      wallet: { ...wallet, value: wallet.tokens * raid.price },
      avatar: this.avatarOf(PLAYER),
      hasTapped: this.#hasTapped,
      notice: this.#noticeLeft > 0 ? this.#notice : "",
      restartIn: Math.ceil(this.#restartIn),
    };
  }
}

export type RaidSnapshot = ReturnType<RaidSession["getSnapshot"]>;
