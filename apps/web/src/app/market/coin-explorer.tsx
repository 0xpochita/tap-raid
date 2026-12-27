"use client";

import { useState } from "react";
import { selectCoins } from "@/application/coins";
import type { CoinQuery } from "@/application/coins";
import type { Coin } from "@/domain/coin";
import { CoinTabs, CoinToolbar } from "./coin-filters";
import type { CoinView } from "./coin-filters";
import { CoinCards, CoinLedger } from "./coin-views";

export function CoinExplorer({ coins }: { coins: Coin[] }) {
  const [query, setQuery] = useState<CoinQuery>({
    tab: "All",
    sort: "Market cap",
    search: "",
  });
  const [view, setView] = useState<CoinView>("Cards");
  const shown = selectCoins(coins, query);
  const change = (changes: Partial<CoinQuery>) =>
    setQuery((current) => ({ ...current, ...changes }));

  return (
    <section aria-label="Coins" className="flex flex-col gap-3">
      <CoinTabs coins={coins} current={query.tab} onChange={(tab) => change({ tab })} />
      <CoinToolbar query={query} onChange={change} view={view} onViewChange={setView} />
      <div className="mt-4">
        {shown.length === 0 ? (
          <p className="rounded-2xl border border-line bg-panel p-8 text-center text-muted">
            No coins match. Try another name or filter.
          </p>
        ) : view === "Cards" ? (
          <CoinCards coins={shown} />
        ) : (
          <CoinLedger coins={shown} />
        )}
      </div>
    </section>
  );
}
