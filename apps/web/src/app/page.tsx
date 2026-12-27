import Link from "next/link";
import { leadingRaid } from "@/application/coins";
import { coinCatalog } from "@/infrastructure/mock-coin-catalog";
import { CoinExplorer } from "./market/coin-explorer";
import { CoinLogo } from "./market/coin-logo";
import { BossHealth, Stat } from "./market/coin-stats";
import { ChristmasLights } from "./market/festive";
import { Hero } from "./market/hero";
import { coinPath, formatUsd } from "./market/format";
import { NetworkTabs } from "./market/network-tabs";
import { RaidAction } from "./market/raid-action";
import { SiteHeader } from "./market/site-header";
import { SnowCap } from "./snow/snow-cap";
import { Snowfall } from "./snow/snowfall";

export default function Home() {
  const coins = coinCatalog.list();
  const leader = leadingRaid(coins);

  return (
    <>
      <Snowfall />
      <SiteHeader current="Raids" />
      <ChristmasLights />
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 pt-5 pb-12 tabular-nums sm:px-6">
        <Hero coins={coins} />

        <NetworkTabs
          practice={
            <>
              {leader && (
                <Link
                  href={coinPath(leader.symbol)}
                  className="group relative flex flex-wrap items-center gap-5 rounded-2xl border border-red bg-panel p-5 pt-10"
                >
                  <SnowCap />
                  <CoinLogo picture={leader.picture} size={84} hasHat />
                  <div className="min-w-44 flex-1">
                    <p className="text-sm text-muted">Closest to the finish</p>
                    <h2 className="text-2xl font-normal tracking-tight">{leader.name}</h2>
                    <p className="text-muted">${leader.symbol}</p>
                  </div>
                  <div className="w-full sm:w-64">
                    <BossHealth health={leader.health} row={leader.row} />
                  </div>
                  <dl className="flex gap-6">
                    <Stat label="Market cap">{formatUsd(leader.marketCap)}</Stat>
                    <Stat label="Holders">{leader.holders}</Stat>
                  </dl>
                  <RaidAction />
                </Link>
              )}

              <CoinExplorer coins={coins} />
            </>
          }
        />
        <p className="text-sm text-muted">
          Coins, prices and traders in practice raids are made up for the demo.
        </p>
      </main>
    </>
  );
}
