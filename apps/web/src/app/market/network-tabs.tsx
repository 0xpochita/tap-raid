"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { formatMoney } from "@/application/format-money";
import type { LiveRaidSummary } from "@/application/live-raid";
import { liveRaids } from "@/infrastructure/http-live-raids";
import { SnowCap } from "../snow/snow-cap";
import { CoinLogo } from "./coin-logo";
import { BossHealth } from "./coin-stats";
import { PoolBadge } from "./pool-badge";
import { RaidAction } from "./raid-action";

const tabs = ["Devnet", "Mainnet"] as const;
type Tab = (typeof tabs)[number];

const LISTED = 6;

function LiveCard({ raid }: { raid: LiveRaidSummary }) {
  const health = 1 - raid.raised / raid.target;
  return (
    <Link
      href={`/devnet/${raid.pool}`}
      className="group relative flex flex-col gap-4 rounded-2xl border border-line bg-panel p-4 pt-7 hover:border-red"
    >
      <SnowCap size="wide" />
      <span className="flex items-center gap-3">
        <CoinLogo picture={raid.picture} size={56} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-lg font-semibold">{raid.name}</span>
          <span className="flex items-center gap-2 text-sm text-muted">
            ${raid.symbol} <PoolBadge kind={raid.isOver ? "DAMM v2" : "DBC"} />
          </span>
        </span>
      </span>
      <BossHealth health={health} />
      <span className="flex items-center justify-between gap-2 text-sm">
        <span className="text-muted">
          {formatMoney(raid.raised, "SOL")} of {formatMoney(raid.target, "SOL")}
        </span>
        <RaidAction isOver={raid.isOver} />
      </span>
    </Link>
  );
}

function DevnetRaids() {
  const [raids, setRaids] = useState<LiveRaidSummary[] | null>(null);
  const [isDown, setIsDown] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    liveRaids.list().then(
      (found) => {
        if (isCurrent) setRaids(found);
      },
      () => {
        if (isCurrent) setIsDown(true);
      },
    );
    return () => {
      isCurrent = false;
    };
  }, []);

  if (raids && raids.length > 0) {
    return (
      <ul className="grid gap-3 pt-2 sm:grid-cols-2 lg:grid-cols-3">
        {raids.slice(0, LISTED).map((raid) => (
          <li key={raid.pool}>
            <LiveCard raid={raid} />
          </li>
        ))}
      </ul>
    );
  }
  const message = isDown
    ? "Devnet raids are not open right now. The practice raids below always work."
    : raids
      ? "No devnet raid is running. Warm up in a practice raid below."
      : "Looking for raids on devnet...";
  return (
    <p className="rounded-2xl border border-line bg-panel p-5 text-muted">{message}</p>
  );
}

export function NetworkTabs({ practice }: { practice: ReactNode }) {
  const [current, setCurrent] = useState<Tab>("Devnet");
  return (
    <section className="flex flex-col gap-5">
      <div role="tablist" aria-label="Network" className="flex gap-1 self-start rounded-full border border-line bg-panel p-1">
        {tabs.map((tab) => (
          <button
            key={tab}
            role="tab"
            aria-selected={tab === current}
            onClick={() => setCurrent(tab)}
            className="h-10 rounded-full px-5 font-semibold text-muted hover:text-ink aria-selected:bg-red aria-selected:text-panel"
          >
            {tab}
          </button>
        ))}
      </div>

      {current === "Devnet" ? (
        <>
          <div>
            <h2 className="text-2xl font-normal tracking-tight">Live on devnet</h2>
            <p className="mb-3 text-muted">
              Real Meteora pools on Solana, paid with test money that has no value.
            </p>
            <DevnetRaids />
          </div>
          <div className="flex flex-col gap-5">
            <div>
              <h2 className="text-2xl font-normal tracking-tight">Practice raids</h2>
              <p className="text-muted">Simulated in your browser, with bots marked BOT.</p>
            </div>
            {practice}
          </div>
        </>
      ) : (
        <div className="rounded-2xl border border-line bg-panel p-6">
          <h2 className="text-2xl font-normal tracking-tight">Mainnet is not open yet</h2>
          <p className="mt-2 max-w-xl text-pretty text-muted">
            Raids with real money stay closed until the game has been tested on devnet and the
            rules for each country are clear. Nothing on this site can spend real money.
          </p>
        </div>
      )}
    </section>
  );
}
