import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { Career } from "@/application/career";
import { raiderDirectory } from "@/infrastructure/mock-raider-directory";
import { CoinLogo } from "../../market/coin-logo";
import { coinPath } from "../../market/format";
import { PageFrame } from "../../market/page-shell";
import { RaidAction } from "../../market/raid-action";
import { Avatar } from "../../raid/avatar";
import { palette } from "../../raid/palette";
import { SnowCap } from "../../snow/snow-cap";
import { BotTag, RaiderCard, percent } from "../raider-card";

const ALIKE = 3;

const countOf = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`;

export function generateStaticParams() {
  return raiderDirectory.list().map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/raiders/[slug]">): Promise<Metadata> {
  const career = raiderDirectory.find((await params).slug);
  return { title: career ? `${career.name} | Tap Raid` : "Tap Raid" };
}

export default function RaiderPage({ params }: PageProps<"/raiders/[slug]">) {
  return (
    <PageFrame current="Raiders">
      <Suspense>
        <RaiderDetail params={params} />
      </Suspense>
    </PageFrame>
  );
}

function Banner({ career, rank }: { career: Career; rank: number }) {
  const stats = [
    ["Hits", career.hits, "/coins/gift.webp"],
    ["Misses", career.misses, "/coins/coal.webp"],
    ["Raids", career.raids.length, "/coins/sleigh.webp"],
  ] as const;
  return (
    <section className="relative rounded-3xl bg-red p-6 pt-11 text-panel sm:p-8 sm:pt-12">
      <SnowCap />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-5">
        <Avatar avatar={career.avatar} size={128} ring={palette.panel} />
        <div className="min-w-56 flex-1">
          <h1 className="text-4xl leading-none font-normal tracking-tight sm:text-6xl">
            {career.name}
          </h1>
          <p className="mt-3 flex flex-wrap items-center gap-2 text-lg">
            <BotTag />
            {career.style}. {career.about}.
          </p>
          {career.titles.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2">
              {career.titles.map(({ name, count }) => (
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
            {percent(career.accuracy)}
          </span>
          <span className="mt-1.5 block">hit rate, number {rank}</span>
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

function RowChart({ rowHits }: { rowHits: number[] }) {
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

function RaidList({ career }: { career: Career }) {
  return (
    <section>
      <h2 className="text-2xl font-normal tracking-tight">Raids</h2>
      <p className="mb-3 text-sm text-muted">
        Join a live one to follow {career.name} or copy their next taps.
      </p>
      <ul className="divide-y divide-line rounded-2xl border border-line bg-panel">
        {career.raids.map(({ coin, hits, misses, accuracy, titles }) => (
          <li key={coin.symbol}>
            <Link
              href={
                coin.isGraduated
                  ? coinPath(coin.symbol)
                  : `${coinPath(coin.symbol)}#raider-${career.trader}`
              }
              className="group flex items-center gap-3 p-3 sm:gap-4 sm:px-4"
            >
              <CoinLogo picture={coin.picture} size={48} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold group-hover:text-red">
                  {coin.name}
                </span>
                <span className="block truncate text-sm text-muted">
                  {[`$${coin.symbol}`, coin.isGraduated ? "finished" : "live", ...titles].join(", ")}
                </span>
              </span>
              <span className="text-right text-sm max-sm:hidden">
                {countOf(hits, "hit")}
                <span className="block text-muted">{countOf(misses, "miss", "misses")}</span>
              </span>
              <span className="w-14 text-right text-lg tracking-tight">{percent(accuracy)}</span>
              <span className="max-sm:hidden">
                <RaidAction isOver={coin.isGraduated} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

async function RaiderDetail({ params }: Pick<PageProps<"/raiders/[slug]">, "params">) {
  const { slug } = await params;
  const career = raiderDirectory.find(slug);
  if (!career) notFound();
  const alike = raiderDirectory
    .list()
    .filter((other) => other.style === career.style && other.slug !== slug)
    .slice(0, ALIKE);

  return (
    <>
      <Link href="/raiders" className="-mb-3 self-start text-sm font-semibold text-muted hover:text-red">
        Back to all raiders
      </Link>
      <Banner career={career} rank={raiderDirectory.rankOf(slug)} />
      <RowChart rowHits={career.rowHits} />
      <RaidList career={career} />
      <section>
        <h2 className="mb-3 text-2xl font-normal tracking-tight">Plays the same way</h2>
        <ul className="grid gap-3 md:grid-cols-3">
          {alike.map((other) => (
            <li key={other.slug}>
              <RaiderCard career={other} />
            </li>
          ))}
        </ul>
      </section>
      <p className="text-sm text-muted">
        This raider is simulated. Past hits do not promise future ones.
      </p>
    </>
  );
}
