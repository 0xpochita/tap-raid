import Link from "next/link";
import { Suspense } from "react";
import { leadingRaid } from "@/application/coins";
import { formatMarketCap } from "@/application/format-money";
import { describeCoin } from "@/application/read-raid";
import type { Coin } from "@/domain/coin";
import { isDevnetOpen } from "@/infrastructure/meteora/devnet-settings";
import { loadRaids } from "./load-raids";
import { CoinExplorer } from "./market/coin-explorer";
import { CoinLogo } from "./market/coin-logo";
import { BossHealth, Stat } from "./market/coin-stats";
import { DevnetDown } from "./market/devnet-down";
import { RefreshEvery } from "./market/devnet-notes";
import { ChristmasLights } from "./market/festive";
import { raidPath } from "./market/format";
import { Hero, HeroStats } from "./market/hero";
import { NetworkTabs } from "./market/network-tabs";
import { RaidAction } from "./market/raid-action";
import { SiteHeader } from "./market/site-header";
import { CoinsSkeleton, HeroStatsSkeleton } from "./skeleton";
import { SnowCap } from "./snow/snow-cap";
import { Snowfall } from "./snow/snowfall";

const REFRESH_SECONDS = 10;

function LeadingRaid({ coin }: { coin: Coin }) {
  return (
    <Link
      href={raidPath(coin.pool)}
      data-tour="leading-raid"
      className="group relative flex flex-wrap items-center gap-5 rounded-2xl border border-red bg-panel p-5 pt-10"
    >
      <SnowCap />
      <CoinLogo picture={coin.picture} size={84} hasHat />
      <div className="min-w-44 flex-1">
        <p className="text-sm text-muted">Closest to the finish</p>
        <h2 className="text-2xl font-normal tracking-tight">{coin.name}</h2>
        <p className="text-muted">${coin.symbol}</p>
      </div>
      <div className="w-full sm:w-64">
        <BossHealth health={coin.health} row={coin.row} />
      </div>
      <dl className="flex gap-6">
        <Stat label="Market cap">{formatMarketCap(coin.marketCap, coin.dollarsPerSol)}</Stat>
        <Stat label="Raiders">{coin.raiders}</Stat>
      </dl>
      <RaidAction />
    </Link>
  );
}

async function LiveCoins() {
  const raids = await loadRaids();
  if (!raids) return <DevnetDown />;
  if (raids.length === 0) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-panel p-6">
        <div>
          <h2 className="text-2xl font-normal tracking-tight">No raid is running</h2>
          <p className="text-muted">Launch a coin and Krampus comes for it at once.</p>
        </div>
        <Link href="/launch" className="rounded-full bg-red px-6 py-3 font-semibold text-panel">
          Launch coin
        </Link>
      </div>
    );
  }
  const coins = raids.map(describeCoin);
  const leader = leadingRaid(coins);
  return (
    <>
      {leader && <LeadingRaid coin={leader} />}
      <CoinExplorer coins={coins} />
    </>
  );
}

async function LiveHeroStats() {
  const raids = await loadRaids();
  return raids && <HeroStats coins={raids.map(describeCoin)} />;
}

export default function Home() {
  return (
    <>
      <Snowfall />
      <SiteHeader current="Raids" />
      <ChristmasLights />
      <RefreshEvery seconds={REFRESH_SECONDS} />
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 pt-5 pb-12 tabular-nums sm:px-6">
        <Hero isOpen={isDevnetOpen()}>
          <Suspense fallback={<HeroStatsSkeleton />}>
            <LiveHeroStats />
          </Suspense>
        </Hero>
        <NetworkTabs isDevnetOpen={isDevnetOpen()}>
          <Suspense fallback={<CoinsSkeleton />}>
            <LiveCoins />
          </Suspense>
        </NetworkTabs>
      </main>
    </>
  );
}
