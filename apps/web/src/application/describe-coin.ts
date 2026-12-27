import type { Coin } from "../domain/coin.ts";
import { ROWS, TARGET_USD, rowTopValue, valueAt } from "../domain/curve.ts";
import { RaidSession } from "./raid-session.ts";

const START_VALUE = valueAt(0);

export type CoinIdentity = Pick<
  Coin,
  "symbol" | "name" | "picture" | "seed" | "startedSeconds"
>;

export function describeCoin(identity: CoinIdentity): Coin {
  const { raid } = new RaidSession(identity.seed, identity.startedSeconds);
  const marketCap = raid.isDefeated ? rowTopValue(ROWS - 1) : valueAt(raid.raised);
  return {
    ...identity,
    marketCap,
    volume: raid.volume,
    holders: raid.wallets.filter((wallet) => wallet.tokens > 0).length,
    change: marketCap / START_VALUE - 1,
    health: 1 - raid.raised / TARGET_USD,
    row: raid.row + 1,
    fee: raid.fee,
    isGraduated: raid.isDefeated,
  };
}
