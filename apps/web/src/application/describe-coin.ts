import type { Coin } from "../domain/coin.ts";
import { ROWS, mainCurve } from "../domain/curve.ts";
import { DEMO_PRICE_USD } from "../domain/play-token.ts";
import { RaidSession } from "./raid-session.ts";

const START_VALUE = mainCurve.valueAt(0);

export type CoinIdentity = Pick<
  Coin,
  "symbol" | "name" | "picture" | "seed" | "startedSeconds"
>;

export function describeCoin(identity: CoinIdentity): Coin {
  const { raid } = new RaidSession(identity.seed, identity.startedSeconds);
  const marketCap = raid.isDefeated ? mainCurve.rowTopValue(ROWS - 1) : mainCurve.valueAt(raid.raised);
  return {
    ...identity,
    marketCap: marketCap * DEMO_PRICE_USD,
    volume: raid.volume * DEMO_PRICE_USD,
    holders: raid.wallets.filter((wallet) => wallet.tokens > 0).length,
    change: marketCap / START_VALUE - 1,
    health: 1 - raid.raised / mainCurve.target,
    row: raid.row + 1,
    fee: raid.fee,
    isGraduated: raid.isDefeated,
  };
}
