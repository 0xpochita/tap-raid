import type { Coin } from "../domain/coin.ts";
import { ROWS } from "../domain/curve.ts";
import type { Raid } from "../domain/raid.ts";
import { raiderName, raiderSlug, styleOf } from "./raiders.ts";
import { describeProfile } from "./social.ts";

export type PlayedRaid = { coin: Coin; raid: Raid };

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

const share = (hits: number, misses: number) =>
  hits + misses > 0 ? hits / (hits + misses) : 0;

type RaidRecord = { hits: number; misses: number; rowHits: number[]; titles: string[] };

export function totalsOf(raids: RaidRecord[]) {
  const hits = sum(raids.map((raid) => raid.hits));
  const misses = sum(raids.map((raid) => raid.misses));
  const titles = new Map<string, number>();
  for (const title of raids.flatMap((raid) => raid.titles)) {
    titles.set(title, (titles.get(title) ?? 0) + 1);
  }
  return {
    hits,
    misses,
    accuracy: share(hits, misses),
    titles: [...titles].map(([name, count]) => ({ name, count })),
    rowHits: Array.from({ length: ROWS }, (_, row) =>
      sum(raids.map(({ rowHits }) => rowHits[row])),
    ),
  };
}

export function describeCareer(played: PlayedRaid[], trader: number) {
  const raids = played
    .map(({ coin, raid }) => ({ coin, profile: describeProfile(raid, trader, ROWS) }))
    .filter(({ profile }) => profile.hits + profile.misses > 0);
  return {
    ...totalsOf(raids.map(({ profile }) => profile)),
    trader,
    avatar: trader - 1,
    slug: raiderSlug(trader),
    name: raiderName(trader),
    style: styleOf(trader).name,
    about: styleOf(trader).summary,
    raids: raids
      .map(({ coin, profile }) => ({
        coin,
        hits: profile.hits,
        misses: profile.misses,
        accuracy: profile.accuracy,
        titles: profile.titles,
      }))
      .sort((a, b) => Number(a.coin.isGraduated) - Number(b.coin.isGraduated) || b.hits - a.hits),
  };
}

export type Career = ReturnType<typeof describeCareer>;
