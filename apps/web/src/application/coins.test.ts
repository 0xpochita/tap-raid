import assert from "node:assert/strict";
import { test } from "node:test";
import type { Coin } from "../domain/coin.ts";
import { coinTabs, countInTab, leadingRaid, selectCoins } from "./coins.ts";

const coin = (symbol: string, changes: Partial<Coin>): Coin => ({
  pool: symbol,
  symbol,
  name: `${symbol} coin`,
  picture: "",
  startedSeconds: 6_000,
  marketCap: 500,
  dollarsPerSol: null,
  volume: 100,
  raiders: 10,
  change: 0,
  health: 0.5,
  row: 4,
  fee: 0.1,
  isOver: false,
  isGraduated: false,
  ...changes,
});

const coins = [
  coin("GIFT", { startedSeconds: 10 }),
  coin("DEER", { row: 12, marketCap: 1700 }),
  coin("COAL", { isOver: true, marketCap: 3000, row: 16 }),
];
const symbols = (query: Partial<Parameters<typeof selectCoins>[1]>) =>
  selectCoins(coins, { tab: "All", sort: "Market cap", search: "", ...query }).map(
    ({ symbol }) => symbol,
  );

test("tabs separate new, rising and finished raids", () => {
  assert.deepEqual(symbols({ tab: "New" }), ["GIFT"]);
  assert.deepEqual(symbols({ tab: "Rising" }), ["DEER"]);
  assert.deepEqual(symbols({ tab: "Boss down" }), ["COAL"]);
  assert.deepEqual(
    coinTabs.map((tab) => countInTab(coins, tab)),
    [3, 1, 1, 1],
  );
});

test("search accepts a dollar sign and ignores case", () => {
  assert.deepEqual(symbols({ search: " $gift " }), ["GIFT"]);
  assert.deepEqual(symbols({ search: "nothing" }), []);
});

test("live raids come first and the leading raid is still live", () => {
  assert.deepEqual(symbols({ sort: "Newest" }), ["GIFT", "DEER", "COAL"]);
  assert.deepEqual(symbols({}), ["DEER", "GIFT", "COAL"]);
  assert.equal(leadingRaid(coins)?.symbol, "DEER");
});
