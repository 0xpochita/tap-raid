import Image from "next/image";
import type { ReactNode } from "react";
import { Avatar } from "../raid/avatar";
import { palette } from "../raid/palette";
import { SnowCap } from "../snow/snow-cap";

type RecordBannerProps = {
  avatar: number;
  hasHat?: boolean;
  name: string;
  titles: { name: string; count: number }[];
  rate: string;
  rateNote: string;
  hits: number;
  misses: number;
  raids: number;
  children: ReactNode;
};

export function RecordBanner({
  avatar, hasHat, name, titles, rate, rateNote, hits, misses, raids, children,
}: RecordBannerProps) {
  const stats = [
    ["Hits", hits, "/coins/gift.webp"],
    ["Misses", misses, "/coins/coal.webp"],
    ["Raids", raids, "/coins/sleigh.webp"],
  ] as const;
  return (
    <section className="relative rounded-3xl bg-red p-6 pt-11 text-panel sm:p-8 sm:pt-12">
      <SnowCap />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-5">
        <Avatar avatar={avatar} size={128} ring={palette.panel} hasHat={hasHat} />
        <div className="min-w-56 flex-1">
          <h1 className="text-4xl leading-none font-normal tracking-tight sm:text-6xl">
            {name}
          </h1>
          <p className="mt-3 flex flex-wrap items-center gap-2 text-lg">
            {children}
          </p>
          {titles.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2">
              {titles.map(({ name, count }) => (
                <li
                  key={name}
                  className="rounded-full bg-panel px-3 py-1 text-sm font-semibold text-red"
                >
                  {name} x{count}
                </li>
              ))}
            </ul>
          )}
        </div>
        <p className="sm:text-right">
          <span className="block text-6xl leading-none tracking-tight">
            {rate}
          </span>
          <span className="mt-1.5 block">{rateNote}</span>
        </p>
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
