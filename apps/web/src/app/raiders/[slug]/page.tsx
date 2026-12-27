import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { Career } from "@/application/career";
import { raiderDirectory } from "@/infrastructure/mock-raider-directory";
import { CoinLogo } from "../../market/coin-logo";
import { coinPath, countOf, percent } from "../../market/format";
import { PageFrame } from "../../market/page-shell";
import { RaidAction } from "../../market/raid-action";
import { BotTag, RaiderCard } from "../raider-card";
import { RecordBanner, RowChart } from "../record-parts";

const ALIKE = 3;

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
      <RecordBanner
        avatar={career.avatar}
        name={career.name}
        titles={career.titles}
        rate={percent(career.accuracy)}
        rateNote={`hit rate, number ${raiderDirectory.rankOf(slug)}`}
        hits={career.hits}
        misses={career.misses}
        raids={career.raids.length}
      >
        <BotTag />
        {career.style}. {career.about}.
      </RecordBanner>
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
