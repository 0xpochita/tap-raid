import type { LiveRaid } from "../domain/live-raid.ts";
import type { Tap } from "../domain/raid.ts";
import { avatarFor, shortenAddress } from "./raid-board.ts";
import { isHit, rankByReturn, topRaider } from "./social.ts";

const RANKED = 5;

const boxOf = ({ row, column }: Tap) => `${row}:${column}`;

export function describeVictory(raid: LiveRaid) {
  const hits = raid.taps.filter(isHit);
  const first = hits.at(0);
  const last = hits.at(-1);
  if (!first || !last) return null;

  const introduce = (trader: number) => {
    const address = raid.traders[trader];
    return { address, name: shortenAddress(address), avatar: avatarFor(address) };
  };
  const boxes = [...Map.groupBy(hits, boxOf).values()].map((taps) => ({
    row: taps[0].row,
    column: taps[0].column,
    hits: taps.length,
    firstHitAt: taps[0].placedAt,
  }));
  const busiest = boxes.reduce((most, box) => (box.hits > most.hits ? box : most));
  const top = topRaider(raid);
  const topHits = hits.filter(({ trader }) => trader === top);

  const raiders = raid.wallets.flatMap((wallet, trader) => (wallet.hits > 0 ? [trader] : []));
  const ranking = rankByReturn(raid, raiders)
    .slice(0, RANKED)
    .map((trader) => ({
      ...introduce(trader),
      hits: raid.wallets[trader].hits,
      share: raid.returnOf(trader),
    }));

  return {
    ranking,
    seconds: raid.elapsed,
    columns: Math.max(raid.column, last.column) + 1,
    hits: hits.length,
    bestChain: raid.bestChain,
    boxes,
    busiest,
    firstBlood: { ...introduce(first.trader), row: first.row, at: first.placedAt },
    topRaider: { ...introduce(top), hits: topHits.length, at: topHits[0].placedAt },
    finalBlow: { ...introduce(last.trader), row: last.row, at: last.placedAt },
  };
}

export type Victory = NonNullable<ReturnType<typeof describeVictory>>;
