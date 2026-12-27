import { ROWS } from "../domain/curve.ts";
import type { RaidView, Tap } from "../domain/raid.ts";
import { PLAYER } from "./raid-board.ts";

const RECENT_TAPS = 5;

export const isHit = (tap: Tap) => tap.status === "hit";

export function topRaider(raid: RaidView) {
  const most = Math.max(...raid.wallets.map(({ hits }) => hits));
  return most > 0 ? raid.wallets.findIndex(({ hits }) => hits === most) : -1;
}

export const rankByReturn = (raid: RaidView, traders: number[]) =>
  traders.toSorted(
    (a, b) =>
      (raid.returnOf(b) ?? -Infinity) - (raid.returnOf(a) ?? -Infinity) ||
      raid.wallets[b].hits - raid.wallets[a].hits,
  );

function bestTrader(raid: RaidView) {
  const [best] = rankByReturn(raid, raid.wallets.map((_, trader) => trader));
  return raid.isDefeated && (raid.returnOf(best) ?? 0) > 0 ? best : -1;
}

export const titlesOf = (raid: RaidView, trader: number) =>
  [
    bestTrader(raid) === trader && "Best trader",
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
  const { hits, misses, tokens } = raid.wallets[trader];
  const taps = raid.taps.filter((tap) => tap.trader === trader);
  return {
    trader,
    hits,
    misses,
    tokens,
    about: introduce(taps, trader),
    titles: titlesOf(raid, trader),
    share: raid.returnOf(trader),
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
