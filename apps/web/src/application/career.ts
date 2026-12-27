import { ROWS } from "../domain/curve.ts";
import type { LiveRaidState } from "./live-raid.ts";
import { avatarFor, shortenAddress } from "./raid-board.ts";
import { readRaid } from "./read-raid.ts";
import { rowHitsOf, titlesOf } from "./social.ts";

type RaidRecord = {
  pool: string;
  symbol: string;
  name: string;
  picture: string;
  startedAt: number;
  isOver: boolean;
  hits: number;
  titles: string[];
  rowHits: number[];
  paid: number;
  worth: number;
};

const recordsOf = (state: LiveRaidState): [string, RaidRecord][] => {
  const raid = readRaid(state);
  const { pool, symbol, name, picture, startedAt, isOver } = state;
  return raid.traders.flatMap((address, trader): [string, RaidRecord][] => {
    const { hits, spent } = raid.wallets[trader];
    if (hits === 0) return [];
    const record = {
      pool, symbol, name, picture, startedAt, isOver, hits,
      titles: titlesOf(raid, trader),
      rowHits: rowHitsOf(raid, trader),
      paid: spent,
      worth: spent * (1 + (raid.returnOf(trader) ?? 0)),
    };
    return [[address, record]];
  });
};

const shareOf = (raids: Pick<RaidRecord, "paid" | "worth">[]) => {
  const paid = raids.reduce((total, raid) => total + raid.paid, 0);
  return paid > 0 ? raids.reduce((total, raid) => total + raid.worth, 0) / paid - 1 : null;
};

function describeCareer(address: string, raids: RaidRecord[]) {
  const titles = Map.groupBy(raids.flatMap((raid) => raid.titles), (title) => title);
  return {
    address,
    name: shortenAddress(address),
    avatar: avatarFor(address),
    share: shareOf(raids),
    hits: raids.reduce((total, { hits }) => total + hits, 0),
    bossesDown: raids.filter(({ isOver }) => isOver).length,
    titles: [...titles].map(([name, earned]) => ({ name, count: earned.length })),
    rowHits: Array.from({ length: ROWS }, (_, row) =>
      raids.reduce((total, { rowHits }) => total + rowHits[row], 0),
    ),
    raids: raids
      .toSorted((a, b) => b.startedAt - a.startedAt)
      .map(({ paid, worth, ...raid }) => ({ ...raid, share: shareOf([{ paid, worth }]) })),
  };
}

export type Career = ReturnType<typeof describeCareer>;

export function describeCareers(states: LiveRaidState[]) {
  const records = Map.groupBy(states.flatMap(recordsOf), ([address]) => address);
  return [...records]
    .map(([address, found]) => describeCareer(address, found.map(([, record]) => record)))
    .sort((a, b) => (b.share ?? -1) - (a.share ?? -1) || b.hits - a.hits);
}
