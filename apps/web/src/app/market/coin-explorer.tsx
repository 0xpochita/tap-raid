"use client";

import { useState } from "react";
import { coinSorts, coinTabs, selectCoins } from "@/application/coins";
import type { CoinQuery } from "@/application/coins";
import type { Coin } from "@/domain/coin";
import { CoinCards, CoinLedger } from "./coin-views";

const views = ["Cards", "Ledger"] as const;

type SwitchProps<T extends string> = {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
};

function Switch<T extends string>({ label, options, value, onChange }: SwitchProps<T>) {
  return (
    <div role="group" aria-label={label} className="flex rounded-full border border-line bg-panel p-1">
      {options.map((option) => (
        <button
          key={option}
          onClick={() => onChange(option)}
          aria-pressed={option === value}
          className="h-9 rounded-full px-2.5 text-sm font-semibold whitespace-nowrap text-muted hover:text-ink aria-pressed:bg-red aria-pressed:text-panel sm:px-4"
        >
          {option}
        </button>
      ))}
    </div>
  );
}

export function CoinExplorer({ coins }: { coins: Coin[] }) {
  const [query, setQuery] = useState<CoinQuery>({
    tab: "All",
    sort: "Market cap",
    search: "",
  });
  const [view, setView] = useState<(typeof views)[number]>("Cards");
  const shown = selectCoins(coins, query);
  const change = (changes: Partial<CoinQuery>) => 
    setQuery((current) => ({ ...current, ...changes }));

  return (
    <section aria-label="Coins" className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <Switch
          label="Filter coins"
          options={coinTabs}
          value={query.tab}
          onChange={(tab) => change({ tab })}
        />
        <Switch
          label="Sort coins"
          options={coinSorts}
          value={query.sort}
          onChange={(sort) => change({ sort })}
        />
        <input
          type="search"
          value={query.search}
          onChange={(event) => change({ search: event.target.value })}
          placeholder="Search coins"
          aria-label="Search coins"
          className="h-11 min-w-40 flex-1 rounded-full border border-line bg-panel px-4 text-base placeholder:text-muted sm:max-w-56"
        />
        <div className="sm:ml-auto">
          <Switch label="View" options={views} value={view} onChange={setView} />
        </div>
      </div>
      {shown.length === 0 ? (
        <p className="rounded-2xl border border-line bg-panel p-8 text-center text-muted">
          No coins match. Try another name or filter.
        </p>
      ) : view === "Cards" ? (
        <CoinCards coins={shown} />
      ) : (
        <CoinLedger coins={shown} />
      )}
    </section>
  );
}
