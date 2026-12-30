import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { formatShare } from "@/application/format-money";
import type { Career } from "@/application/career";
import type { NetworkName } from "@/domain/network";
import { CoinLogo } from "../market/coin-logo";
import { countOf, pathsOn } from "../market/format";
import { RaidAction } from "../market/raid-action";
import { Avatar } from "../raid/avatar";
import { palette } from "../raid/palette";
import { SnowCap } from "../snow/snow-cap";

type RecordBannerProps = {
  career: Pick<Career, "avatar" | "share" | "hits" | "bossesDown" | "titles" | "raids">;
  name: string;
  rank: number | null;
  hasHat?: boolean;
  children: ReactNode;
};

export function RecordBanner({ career, name, rank, hasHat, children }: RecordBannerProps) {
  const stats = [
    ["Profit", formatShare(career.share), "/coins/gift.webp"],
    ["Hits", career.hits, "/coins/snow.webp"],
    ["Bosses down", career.bossesDown, "/mascots/krampus-defeated.webp"],
  ] as const;
  return (
    <section className="relative rounded-3xl bg-red p-6 pt-11 text-panel sm:p-8 sm:pt-12">
      <SnowCap />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-5">
        <Avatar avatar={career.avatar} size={128} ring={palette.panel} hasHat={hasHat} />
        <div className="min-w-56 flex-1">
          <h1 className="text-4xl leading-none font-normal tracking-tight sm:text-6xl">{name}</h1>
          <p className="mt-3 text-lg">{children}</p>
          {career.titles.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2">
              {career.titles.map(({ name: title, count }) => (
                <li
                  key={title}
                  className="rounded-full bg-panel px-3 py-1 text-sm font-semibold text-red"
                >
                  {title} x{count}
                </li>
              ))}
            </ul>
          )}
        </div>
        {rank !== null && (
          <p className="sm:text-right">
            <span className="block text-6xl leading-none tracking-tight">#{rank}</span>
            <span className="mt-1.5 block">by profit</span>
          </p>
        )}
      </div>
      <dl className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
        {stats.map(([label, value, picture]) => (
          <div
            key={label}
            className="flex items-center gap-1.5 rounded-2xl bg-panel p-2 text-ink sm:gap-2.5 sm:p-3"
          >
            <Image src={picture} alt="" width={44} height={44} unoptimized className="max-sm:size-7" />
            <div className="flex flex-col-reverse">
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="text-xl leading-tight">{value}</dd>
            </div>
          </div>
        ))}
      </dl>
    </section>
  );
}

type RaidRecordsProps = { network: NetworkName; raids: Career["raids"] };

export function RaidRecords({ network, raids }: RaidRecordsProps) {
  return (
    <section>
      <h2 className="mb-3 text-2xl font-normal tracking-tight">Raids</h2>
      <ul className="divide-y divide-line rounded-2xl border border-line bg-panel">
        {raids.map(({ pool, symbol, name, picture, hits, share, isOver, titles }) => (
          <li key={pool}>
            <Link
              href={pathsOn(network).raid(pool)}
              className="group flex items-center gap-3 p-3 sm:gap-4 sm:px-4"
            >
              <CoinLogo picture={picture} size={48} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold group-hover:text-red">{name}</span>
                <span className="block truncate text-sm text-muted">
                  {[`$${symbol}`, isOver ? "won" : "live", ...titles].join(", ")}
                </span>
              </span>
              <span className="text-right">
                <span className="block text-lg leading-tight tracking-tight">{formatShare(share)}</span>
                <span className="block text-xs text-muted">{countOf(hits, "hit")}</span>
              </span>
              <span className="max-sm:hidden">
                <RaidAction isOver={isOver} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function RowChart({ rowHits }: { rowHits: number[] }) {
  const most = Math.max(...rowHits);
  const favourite = rowHits.indexOf(most) + 1;
  return (
    <section className="rounded-2xl border border-line bg-panel p-5">
      <h2 className="text-2xl font-normal tracking-tight">Favourite row: {favourite}</h2>
      <p className="text-sm text-muted">Hits in each price row, across every raid</p>
      <ol className="mt-5 flex h-36 items-end gap-1 sm:gap-2">
        {rowHits.map((count, row) => (
          <li
            key={row}
            aria-label={`Row ${row + 1}: ${count} hits`}
            className="flex h-full flex-1 flex-col items-center justify-end gap-1 text-xs text-muted"
          >
            <span className="max-sm:hidden">{count > 0 ? count : ""}</span>
            <span
              className={`min-h-1 w-full rounded-md ${
                row + 1 === favourite ? "bg-red" : "bg-line"
              }`}
              style={{ height: `${Math.round((count / Math.max(1, most)) * 75)}%` }}
            />
            <span>{row + 1}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
