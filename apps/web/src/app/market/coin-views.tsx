import Link from "next/link";
import { formatMarketCap, formatMoney } from "@/application/format-money";
import type { Coin } from "@/domain/coin";
import { CoinLogo } from "./coin-logo";
import { BossHealth, Stat } from "./coin-stats";
import { SnowCap } from "../snow/snow-cap";
import { PoolBadge } from "./pool-badge";
import { RaidAction } from "./raid-action";
import { useNetwork } from "../network";
import { formatAge, formatChange, pathsOn } from "./format";

const feeLabel = (coin: Coin) =>
  coin.isOver ? "Raid over" : `${(coin.fee * 100).toFixed(1)}% fee`;

const poolOf = (coin: Coin) => (coin.isGraduated ? "DAMM v2" : "DBC");

export function CoinCards({ coins }: { coins: Coin[] }) {
  const paths = pathsOn(useNetwork());
  return (
    <ul className="grid gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {coins.map((coin) => (
        <li key={coin.pool}>
          <Link
            href={paths.raid(coin.pool)}
            className="group relative flex h-full flex-col rounded-2xl border border-line bg-panel hover:border-red"
          >
            <SnowCap />
            <div className="flex flex-1 flex-col gap-4 p-4 pt-9">
            <div className="flex items-center gap-3">
              <CoinLogo picture={coin.picture} size={52} hasHat />
              <div className="min-w-0 flex-1">
                <h3 className="truncate font-semibold">{coin.name}</h3>
                <p className="truncate text-sm text-muted">
                  ${coin.symbol}, {formatAge(coin.startedSeconds)}
                </p>
              </div>
              <span className="self-start">
                <PoolBadge kind={poolOf(coin)} />
              </span>
            </div>
            <dl className="grid grid-cols-2 gap-3">
              <Stat label="Market cap">{formatMarketCap(coin.marketCap, coin.dollarsPerSol)}</Stat>
              <Stat label="Volume">{formatMoney(coin.volume, "SOL")}</Stat>
              <Stat label="Raiders">{coin.raiders}</Stat>
              <Stat label="Since start">{formatChange(coin.change)}</Stat>
            </dl>
            <div className="mt-auto flex flex-col gap-4">
              <BossHealth health={coin.health} row={coin.row} />
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted">{feeLabel(coin)}</span>
                <RaidAction isOver={coin.isOver} />
              </div>
            </div>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function CoinLedger({ coins }: { coins: Coin[] }) {
  const paths = pathsOn(useNetwork());
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-panel">
      <table className="w-full min-w-3xl text-right text-sm">
        <thead className="text-xs text-muted">
          <tr className="border-b border-line [&>th]:px-4 [&>th]:py-3 [&>th]:font-medium">
            <th scope="col" className="text-left">Coin</th>
            <th scope="col" className="text-left">Pool</th>
            <th scope="col">Market cap</th>
            <th scope="col">Volume</th>
            <th scope="col">Raiders</th>
            <th scope="col">Since start</th>
            <th scope="col">Fee</th>
            <th scope="col" className="w-56 text-left">Boss</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {coins.map((coin) => (
            <tr key={coin.pool} className="hover:bg-snow [&>td]:px-4 [&>td]:py-3">
              <td className="text-left">
                <Link
                  href={paths.raid(coin.pool)}
                  className="flex items-center gap-3 font-semibold hover:text-red"
                >
                  <CoinLogo picture={coin.picture} size={36} />
                  <span>
                    {coin.name}
                    <span className="block text-xs font-normal text-muted">
                      ${coin.symbol}, {formatAge(coin.startedSeconds)}
                    </span>
                  </span>
                </Link>
              </td>
              <td className="text-left">
                <PoolBadge kind={poolOf(coin)} />
              </td>
              <td className="font-semibold">{formatMarketCap(coin.marketCap, coin.dollarsPerSol)}</td>
              <td>{formatMoney(coin.volume, "SOL")}</td>
              <td>{coin.raiders}</td>
              <td>{formatChange(coin.change)}</td>
              <td>{feeLabel(coin)}</td>
              <td className="text-left">
                <BossHealth health={coin.health} row={coin.row} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
