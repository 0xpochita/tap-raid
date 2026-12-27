import { ROWS } from "../domain/curve.ts";
import type { Exit } from "../domain/exit.ts";
import type { RaidView, Wallet } from "../domain/raid.ts";
import type { SocialScene } from "./social-desk.ts";

export const PLAYER = 0;
export const PLAYER_AVATARS = 8;
const TRADER_AVATARS = 40;
const REACTION_SECONDS = 1.6;
const FINAL_ROWS = 3;

export type BossMood = "taunting" | "healing" | "cracked" | "furious" | "defeated";

export const playerAvatar = (choice: number) => TRADER_AVATARS + choice;

export const avatarFor = (address: string) =>
  [...address].reduce((hash, letter) => (hash * 31 + letter.charCodeAt(0)) >>> 0, 7) %
  TRADER_AVATARS;

export const shortenAddress = (address: string) =>
  `${address.slice(0, 4)}...${address.slice(-4)}`;

export function moodOf(raid: RaidView): BossMood {
  if (raid.isDefeated) return "defeated";
  if (raid.elapsed - raid.lastArmourBreakAt < REACTION_SECONDS) return "cracked";
  if (raid.elapsed - raid.lastSaleAt < REACTION_SECONDS) return "healing";
  return raid.row >= ROWS - FINAL_ROWS ? "furious" : "taunting";
}

export type SaleOutcome = { value: number; gain: number; share: number };

export type BoardScene = {
  readonly raid: RaidView;
  readonly mood: BossMood;
  readonly picture: string;
  readonly stake: number;
  readonly isAiming: boolean;
  readonly exit: Exit | null;
  saleAt(row: number): SaleOutcome | null;
  nameOf(trader: number): string;
  readonly dollarsPerSol: number | null;
  avatarOf(trader: number): number;
  isSpotlit(trader: number): boolean;
};

export type RaidSnapshot = {
  mood: BossMood;
  health: number;
  row: number;
  fee: number;
  secondsLeft: number;
  strikeMultiple: number;
  chain: number;
  elapsed: number;
  raiders: number;
  size: number;
  inTraps: number;
  wallet: Wallet & { value: number; sale: SaleOutcome };
  exit: (SaleOutcome & Exit) | null;
  isAiming: boolean;
  avatar: number;
  hasTapped: boolean;
  notice: string;
  receipt: string | null;
  social: SocialScene;
};

export type RaidControls = BoardScene & {
  subscribe(listener: () => void): () => void;
  getSnapshot(): RaidSnapshot;
  advance(seconds: number): void;
  tap(row: number, column: number): void;
  strike(): void;
  sellAll(): void;
  cancelTraps(): void;
  aim(): void;
  removeExit(): void;
  chooseSize(size: number): void;
  openRaiders(): void;
  openBox(row: number, column: number): void;
  openRaider(trader: number): void;
  closeRaider(): void;
  closeSocial(): void;
  toggleFollow(trader: number): void;
};
