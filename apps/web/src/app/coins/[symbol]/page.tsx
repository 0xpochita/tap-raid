import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RaidSession } from "@/application/raid-session";
import { describeVictory } from "@/application/victory";
import { coinCatalog } from "@/infrastructure/mock-coin-catalog";
import { PageFrame } from "../../market/page-shell";
import { SiteHeader } from "../../market/site-header";
import { RaidGame } from "../../raid/raid-game";
import { ReplayResult } from "../../result/replay-result";
import { VictoryBanner } from "../../result/victory-banner";
import { SnowCap } from "../../snow/snow-cap";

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
  const victory = describeVictory(new RaidSession(coin.seed, coin.startedSeconds).raid);
  if (!victory) return <RaidGame key={coin.symbol} coin={coin} />;

  return (
    <PageFrame current="Raids">
      <VictoryBanner coin={coin} victory={victory} />
      <ReplayResult seed={coin.seed} victory={victory} />
      <Link
        href="/"
        className="relative self-center rounded-full bg-red px-10 py-3.5 text-center font-semibold text-panel hover:bg-red/85"
      >
        <SnowCap size="wide" />
        Find a live raid
      </Link>
      <p className="text-center text-sm text-muted">
        Every raider and trade in this raid is simulated.
      </p>
    </PageFrame>
  );
}
