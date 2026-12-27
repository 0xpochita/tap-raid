import Image from "next/image";
import { coinSorts, coinTabs, countInTab } from "@/application/coins";
import type { CoinQuery } from "@/application/coins";
import type { Coin } from "@/domain/coin";
import { SnowCap } from "../snow/snow-cap";

export const coinViews = ["Cards", "Ledger"] as const;
export type CoinView = (typeof coinViews)[number];

const tabPictures: Record<CoinQuery["tab"], string> = {
  All: "/mascots/santa.webp",
  New: "/coins/gift.webp",
  Rising: "/coins/sleigh.webp",
  "Boss down": "/mascots/krampus-defeated.webp",
};

const viewIcons: Record<CoinView, string> = {
  Cards: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  Ledger: "M4 6h16M4 12h16M4 18h16",
};

const iconProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

type TabsProps = {
  coins: Coin[];
  current: CoinQuery["tab"];
  onChange: (tab: CoinQuery["tab"]) => void;
};

export function CoinTabs({ coins, current, onChange }: TabsProps) {
  return (
    <div role="group" aria-label="Filter coins" className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {coinTabs.map((tab) => {
        const count = countInTab(coins, tab);
        const isCurrent = tab === current;
        return (
          <button
            key={tab}
            onClick={() => onChange(tab)}
            aria-pressed={isCurrent}
            className={`group relative flex items-center gap-2.5 rounded-2xl border p-2.5 text-left sm:gap-3 sm:pr-4 ${
              isCurrent
                ? "border-red bg-red text-panel"
                : "border-line bg-panel hover:border-red"
            }`}
          >
            {isCurrent && <SnowCap size="wide" />}
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-snow">
              <Image
                src={tabPictures[tab]}
                alt=""
                width={40}
                height={40}
                unoptimized
                className="transition-transform group-hover:-rotate-6 motion-reduce:transition-none"
              />
            </span>
            <span>
              <span className="block font-semibold whitespace-nowrap max-sm:text-sm">{tab}</span>
              <span className={`block text-sm ${isCurrent ? "" : "text-muted"}`}>
                {count} {count === 1 ? "coin" : "coins"}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

type ToolbarProps = {
  query: CoinQuery;
  onChange: (changes: Partial<CoinQuery>) => void;
  view: CoinView;
  onViewChange: (view: CoinView) => void;
};

export function CoinToolbar({ query, onChange, view, onViewChange }: ToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-line bg-panel p-2">
      <label className="flex h-11 min-w-40 flex-1 items-center gap-2.5 rounded-xl bg-snow px-3.5 text-muted focus-within:outline-2 focus-within:outline-red">
        <svg {...iconProps} className="size-5 shrink-0">
          <circle cx="11" cy="11" r="6.5" />
          <path d="m16 16 4.5 4.5" />
        </svg>
        <input
          type="search"
          value={query.search}
          onChange={(event) => onChange({ search: event.target.value })}
          placeholder="Search coins"
          aria-label="Search coins"
          className="w-full bg-transparent text-base text-ink outline-none placeholder:text-muted"
        />
      </label>

      <div role="group" aria-label="Sort coins" className="flex items-center max-sm:order-last max-sm:w-full max-sm:justify-between">
        <span className="px-2 text-sm text-muted max-lg:hidden">Sort by</span>
        {coinSorts.map((sort) => (
          <button
            key={sort}
            onClick={() => onChange({ sort })}
            aria-pressed={sort === query.sort}
            className="group h-11 rounded-full p-[3px] text-sm font-semibold whitespace-nowrap aria-pressed:bg-[url(/candy-stripe.svg)]"
          >
            <span className="flex h-full items-center rounded-full bg-panel px-2.5 text-muted group-hover:text-red group-aria-pressed:text-ink sm:px-3.5">
              {sort}
            </span>
          </button>
        ))}
      </div>

      <div role="group" aria-label="View" className="flex gap-1">
        {coinViews.map((option) => (
          <button
            key={option}
            onClick={() => onViewChange(option)}
            aria-label={`${option} view`}
            aria-pressed={option === view}
            title={`${option} view`}
            className="grid size-11 place-items-center rounded-xl text-muted hover:bg-snow aria-pressed:bg-red aria-pressed:text-panel"
          >
            <svg {...iconProps} className="size-5">
              <path d={viewIcons[option]} />
            </svg>
          </button>
        ))}
      </div>
    </div>
  );
}
