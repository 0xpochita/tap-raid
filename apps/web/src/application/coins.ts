import { isNew, isRising } from "../domain/coin.ts";
import type { Coin } from "../domain/coin.ts";

export type CoinCatalog = {
  list(): Coin[];
  find(symbol: string): Coin | undefined;
};

export const coinTabs = ["All", "New", "Rising", "Boss down"] as const;
export const coinSorts = ["Market cap", "Newest", "Volume", "Holders"] as const;

export type CoinQuery = {
  tab: (typeof coinTabs)[number];
  sort: (typeof coinSorts)[number];
  search: string;
};

const tabRules: Record<CoinQuery["tab"], (coin: Coin) => boolean> = {
  New: isNew,
  Rising: isRising,
  "Boss down": (coin) => coin.isGraduated,
  All: () => true,
};

const sortRules: Record<CoinQuery["sort"], (a: Coin, b: Coin) => number> = {
  "Market cap": (a, b) => b.marketCap - a.marketCap,
  Newest: (a, b) => a.startedSeconds - b.startedSeconds,
  Volume: (a, b) => b.volume - a.volume,
  Holders: (a, b) => b.holders - a.holders,
};

export const countInTab = (coins: Coin[], tab: CoinQuery["tab"]) =>
  coins.filter(tabRules[tab]).length;

export function selectCoins(coins: Coin[], { tab, sort, search }: CoinQuery) {
  const text = search.trim().replace(/^\$/, "").toLowerCase();
  return coins
    .filter(tabRules[tab])
    .filter(({ name, symbol }) => `${name} ${symbol}`.toLowerCase().includes(text))
    .toSorted(
      (a, b) => Number(a.isGraduated) - Number(b.isGraduated) || sortRules[sort](a, b),
    );
}

export const leadingRaid = (coins: Coin[]) =>
  coins.filter((coin) => !coin.isGraduated).toSorted(sortRules["Market cap"]).at(0);
