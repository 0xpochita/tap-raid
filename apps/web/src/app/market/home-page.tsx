import Link from "next/link";
import { Suspense } from "react";
import { leadingRaid } from "@/application/coins";
import { formatMarketCap } from "@/application/format-money";
import { describeCoin } from "@/application/read-raid";
import type { Coin } from "@/domain/coin";
import type { NetworkName } from "@/domain/network";
import { isOpen } from "@/infrastructure/meteora/network-settings";
import { loadRaids } from "../load-raids";
import { NetworkProvider } from "../network";
import { CoinsSkeleton, HeroStatsSkeleton } from "../skeleton";
import { SnowCap } from "../snow/snow-cap";
import { Snowfall } from "../snow/snowfall";
import { CoinExplorer } from "./coin-explorer";
import { CoinLogo } from "./coin-logo";
import { BossHealth, Stat } from "./coin-stats";
import { NetworkDown } from "./network-down";
import { RefreshEvery } from "./refresh-every";
import { BetaButton } from "./beta-button";
import { BetaNotice } from "./beta-notice";
import { ChristmasLights } from "./festive";
import { pathsOn } from "./format";
import { Hero, HeroStats } from "./hero";
import { NetworkTabs } from "./network-tabs";
import { RaidAction } from "./raid-action";
import { SiteHeader } from "./site-header";

const REFRESH_SECONDS = 10;

type OnNetwork = { network: NetworkName };

function LeadingRaid({ coin, network }: OnNetwork & { coin: Coin }) {
  return (
    <Link
      href={pathsOn(network).raid(coin.pool)}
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

async function LiveCoins({ network }: OnNetwork) {
  const raids = await loadRaids(network);
  if (!raids) return <NetworkDown network={network} />;
  if (raids.length === 0) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-panel p-6">
        <div className="flex flex-col">
          <h2 className="text-2xl font-normal tracking-tight">No raid is running</h2>
          <p className="mb-3 text-muted">Launch a coin and Krampus comes for it at once.</p>
          {network === "mainnet" && <BetaButton />}
        </div>
        <Link
          href={pathsOn(network).launch}
          className="rounded-full bg-red px-6 py-3 font-semibold text-panel"
        >
          Launch coin
        </Link>
      </div>
    );
  }
  const coins = raids.map(describeCoin);
  const leader = leadingRaid(coins);
  return (
    <>
      {network === "mainnet" && <BetaButton />}
      {leader && <LeadingRaid coin={leader} network={network} />}
      <CoinExplorer coins={coins} />
    </>
  );
}

async function LiveHeroStats({ network }: OnNetwork) {
  const raids = await loadRaids(network);
  return raids && <HeroStats coins={raids.map(describeCoin)} />;
}

export function HomePage({ network }: OnNetwork) {
  return (
    <NetworkProvider network={network}>
      {network === "mainnet" && isOpen(network) && <BetaNotice />}
      <Snowfall />
      <SiteHeader network={network} current="Raids" />
      <ChristmasLights />
      <RefreshEvery seconds={REFRESH_SECONDS} />
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 pt-5 pb-12 tabular-nums sm:px-6">
        <Hero network={network} isOpen={isOpen(network)}>
          <Suspense fallback={<HeroStatsSkeleton />}>
            <LiveHeroStats network={network} />
          </Suspense>
        </Hero>
        <NetworkTabs network={network} isOpen={isOpen(network)}>
          <Suspense fallback={<CoinsSkeleton />}>
            <LiveCoins network={network} />
          </Suspense>
        </NetworkTabs>
      </main>
    </NetworkProvider>
  );
}
