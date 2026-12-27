import { ROWS } from "../domain/curve.ts";
import type { RaidView, Tap } from "../domain/raid.ts";
import { PLAYER } from "./raid-board.ts";

const RECENT_TAPS = 5;
const MILLION = 1e6;

export const isHit = (tap: Tap) => tap.status === "hit";

export function topRaider(raid: RaidView) {
  const most = Math.max(...raid.wallets.map(({ hits }) => hits));
  return most > 0 ? raid.wallets.findIndex(({ hits }) => hits === most) : -1;
}

export const titlesOf = (raid: RaidView, trader: number) =>
  [
    raid.taps.find(isHit)?.trader === trader && "First Blood",
    topRaider(raid) === trader && "Top raider",
  ].filter((title) => title !== false);

export const rowHitsOf = (raid: RaidView, trader: number) =>
  Array.from(
    { length: ROWS },
    (_, row) =>
      raid.taps.filter((tap) => isHit(tap) && tap.trader === trader && tap.row === row).length,
  );

function introduce(taps: Tap[], trader: number) {
  if (trader !== PLAYER) return "Trades from their own wallet";
  return taps.length === 0 ? "New raider. Tap a box to start" : "Your taps in this raid";
}

export function describeProfile(raid: RaidView, trader: number) {
  const { hits, misses, spent, tokens } = raid.wallets[trader];
  const taps = raid.taps.filter((tap) => tap.trader === trader);
  const bought = taps.reduce((total, tap) => total + tap.tokens, 0);
  return {
    trader,
    hits,
    misses,
    tokens,
    about: introduce(taps, trader),
    titles: titlesOf(raid, trader),
    averagePrice: bought > 0 ? (spent / bought) * MILLION : null,
    rowHits: rowHitsOf(raid, trader),
    recent: taps
      .slice(-RECENT_TAPS)
      .reverse()
      .map(({ row, amount, status, placedAt }) => ({ row, amount, status, placedAt })),
  };
}

export const tradersIn = (raid: RaidView, row: number, column: number) => [
  ...new Set(
    raid.taps
      .filter((tap) => tap.row === row && tap.column === column && isHit(tap))
      .map((tap) => tap.trader),
  ),
];
