import type { Raid, Tap } from "../domain/raid.ts";
import { raiderName, raiderSlug } from "./raiders.ts";
import { leaderOf } from "./social.ts";

const isHit = (tap: Tap) => tap.status === "hit";

const boxOf = ({ row, column }: Tap) => `${row}:${column}`;

const describeTrader = (trader: number) => ({
  name: raiderName(trader),
  slug: raiderSlug(trader),
  avatar: trader - 1,
});

export function describeVictory(raid: Raid) {
  const hits = raid.taps
    .filter(isHit)
    .sort((first, second) => first.settledAt - second.settledAt);
  const [first] = hits;
  const last = hits.at(-1);
  if (!raid.isDefeated || !last) return null;

  const boxes = [...Map.groupBy(hits, boxOf).values()].map((taps) => ({
    row: taps[0].row,
    column: taps[0].column,
    hits: taps.length,
    firstHitAt: taps[0].settledAt,
  }));
  const busiest = boxes.reduce((most, box) => (box.hits > most.hits ? box : most));
  const trapMaster = leaderOf(raid, (tap) => tap.isTrap && isHit(tap));
  const trapHits = hits.filter((tap) => tap.isTrap && tap.trader === trapMaster);

  return {
    seconds: raid.elapsed,
    columns: raid.column + 1,
    hits: hits.length,
    bestChain: raid.bestChain,
    boxes,
    busiest,
    firstBlood: { ...describeTrader(first.trader), row: first.row, at: first.settledAt },
    trapMaster:
      trapHits.length > 0
        ? {
            ...describeTrader(trapMaster),
            traps: trapHits.length,
            at: trapHits[0].settledAt,
          }
        : null,
    finalBlow: { ...describeTrader(last.trader), row: last.row, at: last.settledAt },
  };
}

export type Victory = NonNullable<ReturnType<typeof describeVictory>>;
