import Image from "next/image";
import { formatMarketCap, formatMoney } from "@/application/format-money";
import type { Victory } from "@/application/victory";
import type { Coin } from "@/domain/coin";
import { CoinLogo } from "../market/coin-logo";
import { formatChange, formatClock } from "../market/format";
import { PoolBadge } from "../market/pool-badge";
import { SnowCap } from "../snow/snow-cap";

export function VictoryBanner({ coin, victory }: { coin: Coin; victory: Victory }) {
  const stats = [
    ["Final market cap", formatMarketCap(coin.marketCap, coin.dollarsPerSol)],
    ["Since start", formatChange(coin.change)],
    ["Volume", formatMoney(coin.volume, "SOL")],
    ["Raiders", coin.raiders],
    ["Longest chain", `x${victory.bestChain}`],
  ];
  return (
    <section className="relative rounded-3xl bg-red p-5 pt-11 text-panel sm:p-8 sm:pt-12">
      <SnowCap />
      <div className="flex items-center gap-6">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-3">
            <span className="text-ink">
              <CoinLogo picture={coin.picture} size={56} hasHat />
            </span>
            <div>
              <p className="font-semibold">{coin.name}</p>
              <p className="flex flex-wrap items-center gap-2">
                ${coin.symbol} <PoolBadge kind={coin.isGraduated ? "DAMM v2" : "DBC"} />
              </p>
            </div>
          </div>
          <h1 className="mt-5 text-4xl leading-none font-normal tracking-tight text-balance sm:text-6xl">
            Krampus fell in {formatClock(victory.seconds)}
          </h1>
          <p className="mt-3 max-w-lg text-pretty sm:text-lg">
            The crowd raised everything this launch needed. Every hit below is a real trade on
            Solana devnet.
          </p>
        </div>
        <Image
          src="/mascots/krampus-defeated.webp"
          alt="Krampus, defeated"
          width={220}
          height={220}
          priority
          unoptimized
          className="shrink-0 max-md:hidden"
        />
      </div>
      <dl className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-5 sm:gap-3">
        {stats.map(([label, value]) => (
          <div
            key={label}
            className="flex flex-col-reverse rounded-2xl bg-panel p-3 text-ink max-sm:first:col-span-2"
          >
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="text-xl leading-tight">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
