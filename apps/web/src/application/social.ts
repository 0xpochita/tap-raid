import type { RaidView, Tap } from "../domain/raid.ts";
import { PLAYER, raiderName, styleOf } from "./raiders.ts";

export type SocialView =
  | { kind: "list"; title: string; traders: number[] }
  | { kind: "raider"; trader: number; from: SocialView | null };

const RECENT_TAPS = 5;
const TRAPPER_SHARE = 0.65;
const STRIKER_SHARE = 0.35;

const isHit = (tap: Tap) => tap.status === "hit";

export function leaderOf(raid: RaidView, counts: (tap: Tap) => boolean) {
  const totals = raid.wallets.map(() => 0);
  for (const tap of raid.taps) if (counts(tap)) totals[tap.trader] += 1;
  const most = Math.max(...totals);
  return most > 0 ? totals.indexOf(most) : -1;
}

export type People = {
  areBots: boolean;
  nameOf(trader: number): string;
  styleOf(trader: number): { name: string; summary: string };
};

export const bots: People = { areBots: true, nameOf: raiderName, styleOf };

function describeStyle(raid: RaidView, trader: number, people: People) {
  if (trader !== PLAYER) return people.styleOf(trader);
  const taps = raid.taps.filter((tap) => tap.trader === PLAYER);
  return ownStyle(taps.filter((tap) => tap.isTrap).length, taps.length);
}

export function ownStyle(traps: number, taps: number) {
  if (taps === 0) return { name: "New raider", summary: "Tap a box to start your record" };
  const trapShare = traps / taps;
  if (trapShare >= TRAPPER_SHARE) return { name: "Trapper", summary: "You plan ahead" };
  if (trapShare <= STRIKER_SHARE) return { name: "Striker", summary: "You buy right now" };
  return { name: "All-rounder", summary: "You mix strikes and traps" };
}

export function describeRaider(raid: RaidView, trader: number, people = bots) {
  const { hits, misses, spent } = raid.wallets[trader];
  const settled = hits + misses;
  return {
    trader,
    name: people.nameOf(trader),
    isBot: people.areBots && trader !== PLAYER,
    style: describeStyle(raid, trader, people).name,
    hits,
    misses,
    accuracy: settled > 0 ? hits / settled : 0,
    spent,
  };
}

export type RaiderSummary = ReturnType<typeof describeRaider>;

export function describeProfile(raid: RaidView, trader: number, rows: number, people = bots) {
  const taps = raid.taps.filter((tap) => tap.trader === trader);
  const hits = taps.filter(isHit);
  const bought = hits.reduce((total, tap) => total + tap.tokens, 0);
  const summary = describeRaider(raid, trader, people);
  const titles = [
    raid.taps.find(isHit)?.trader === trader && "First Blood",
    leaderOf(raid, (tap) => tap.isTrap && isHit(tap)) === trader && "Trap Master",
  ].filter((title) => title !== false);
  return {
    ...summary,
    about: describeStyle(raid, trader, people).summary,
    titles,
    averagePrice: bought > 0 ? (summary.spent / bought) * 1e6 : null,
    rowHits: Array.from(
      { length: rows },
      (_, row) => hits.filter((tap) => tap.row === row).length,
    ),
    recent: taps
      .slice(-RECENT_TAPS)
      .reverse()
      .map(({ row, isTrap, status, placedAt }) => ({ row, isTrap, status, placedAt })),
  };
}

export type RaiderProfile = ReturnType<typeof describeProfile>;

export const byAccuracy = (a: RaiderSummary, b: RaiderSummary) =>
  b.accuracy - a.accuracy || b.hits - a.hits;

export const tradersIn = (raid: RaidView, row: number, column: number) => [
  ...new Set(
    raid.taps
      .filter((tap) => tap.row === row && tap.column === column && isHit(tap))
      .map((tap) => tap.trader),
  ),
];
