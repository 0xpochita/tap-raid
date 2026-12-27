import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { coinCatalog } from "@/infrastructure/mock-coin-catalog";
import { CoinLogo } from "../../market/coin-logo";
import { BossHealth, Stat } from "../../market/coin-stats";
import { formatChange, formatUsd } from "../../market/format";
import { PoolBadge } from "../../market/pool-badge";
import { SiteHeader } from "../../market/site-header";
import { SnowCap } from "../../snow/snow-cap";
import { Snowfall } from "../../snow/snowfall";
import { RaidGame } from "../../raid/raid-game";

export function generateStaticParams() {
  return coinCatalog.list().map(({ symbol }) => ({ symbol: symbol.toLowerCase() }));
}

export async function generateMetadata({
  params,
}: PageProps<"/coins/[symbol]">): Promise<Metadata> {
  const coin = coinCatalog.find((await params).symbol);
  return { title: coin ? `$${coin.symbol} raid | Tap Raid` : "Tap Raid" };
}

export default function CoinPage({ params }: PageProps<"/coins/[symbol]">) {
  return (
    <Suspense fallback={<SiteHeader />}>
      <CoinDetail params={params} />
    </Suspense>
  );
}

async function CoinDetail({ params }: Pick<PageProps<"/coins/[symbol]">, "params">) {
  const coin = coinCatalog.find((await params).symbol);
  if (!coin) notFound();
  if (!coin.isGraduated) return <RaidGame key={coin.symbol} coin={coin} />;

  return (
    <>
      <Snowfall />
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-lg flex-col gap-5 px-4 py-10 tabular-nums">
        <div className="flex items-center gap-4">
          <CoinLogo picture={coin.picture} size={72} hasHat />
          <div>
            <h1 className="text-2xl font-normal tracking-tight">{coin.name}</h1>
            <p className="flex items-center gap-2 text-muted">
              ${coin.symbol} <PoolBadge kind="DAMM v2" />
            </p>
          </div>
        </div>
        <p>
          This raid is over. The crowd beat Krampus, so in a real launch the coin would now
          trade in a normal Meteora pool.
        </p>
        <BossHealth health={coin.health} row={coin.row} />
        <dl className="grid grid-cols-2 gap-4 rounded-2xl border border-line bg-panel p-5">
          <Stat label="Final market cap">{formatUsd(coin.marketCap)}</Stat>
          <Stat label="Volume">{formatUsd(coin.volume)}</Stat>
          <Stat label="Holders">{coin.holders}</Stat>
          <Stat label="Since start">{formatChange(coin.change)}</Stat>
        </dl>
        <Link
          href="/"
          className="relative mt-2 rounded-full bg-red px-6 py-3.5 text-center font-semibold text-panel hover:bg-red/85"
        >
          <SnowCap size="wide" />
          Find a live raid
        </Link>
      </main>
    </>
  );
}
