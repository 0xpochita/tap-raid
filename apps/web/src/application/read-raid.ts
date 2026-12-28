import { createCurve, miniBoss } from "../domain/curve.ts";
import type { Coin } from "../domain/coin.ts";
import { LiveRaid } from "../domain/live-raid.ts";
import type { LiveRaidState } from "./live-raid.ts";

export const NOBODY = "";

export const curveFor = ({ target }: Pick<LiveRaidState, "target">) =>
  createCurve({ ...miniBoss, target });

export const hasUnreadTrades = ({ raised, swaps }: LiveRaidState) =>
  (swaps.at(-1)?.raised ?? 0) < raised;

export function readRaid(state: LiveRaidState) {
  const raid = new LiveRaid(curveFor(state), NOBODY);
  raid.sync((state.finishedAt ?? state.now) - state.startedAt);
  raid.absorb(state.swaps, state.startedAt);
  raid.settle(state.raised);
  return raid;
}

export function describeCoin(state: LiveRaidState): Coin {
  const raid = readRaid(state);
  const { curve } = raid;
  const marketCap = curve.valueAt(raid.raised);
  return {
    pool: state.pool,
    symbol: state.symbol,
    name: state.name,
    picture: state.picture,
    startedSeconds: Math.max(0, state.now - state.startedAt),
    marketCap,
    dollarsPerSol: state.dollarsPerSol,
    volume: raid.volume,
    raiders: raid.wallets.filter(({ hits }) => hits > 0).length,
    change: marketCap / curve.valueAt(0) - 1,
    health: 1 - raid.raised / curve.target,
    row: raid.row + 1,
    fee: raid.fee,
    isOver: state.isOver,
    isGraduated: state.normalPool !== null,
  };
}
