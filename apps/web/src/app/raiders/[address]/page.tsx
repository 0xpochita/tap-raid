import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { describeCareers } from "@/application/career";
import { exploreOn } from "@/infrastructure/explorer";
import { loadRaids } from "../../load-raids";
import { DevnetDown } from "../../market/devnet-notes";
import { PageFrame } from "../../market/page-shell";
import { RaiderSkeleton } from "../../skeleton";
import { RaidRecords, RecordBanner, RowChart } from "../record-parts";

export const metadata: Metadata = { title: "Raider | Tap Raid" };

async function RaiderDetail({ params }: Pick<PageProps<"/raiders/[address]">, "params">) {
  const { address } = await params;
  const raids = await loadRaids();
  if (!raids) return <DevnetDown />;
  const careers = describeCareers(raids);
  const place = careers.findIndex((career) => career.address === address);
  if (place < 0) notFound();
  const career = careers[place];
  return (
    <>
      <RecordBanner career={career} name={career.name} rank={place + 1}>
        <a
          href={exploreOn("devnet", "account", address)}
          target="_blank"
          rel="noreferrer"
          className="underline"
        >
          See this wallet on devnet
        </a>
      </RecordBanner>
      <RowChart rowHits={career.rowHits} />
      <RaidRecords raids={career.raids} />
    </>
  );
}

export default function RaiderPage({ params }: PageProps<"/raiders/[address]">) {
  return (
    <PageFrame current="Raiders">
      <Link
        href="/raiders"
        className="-mb-3 self-start text-sm font-semibold text-muted hover:text-red"
      >
        Back to all raiders
      </Link>
      <Suspense fallback={<RaiderSkeleton />}>
        <RaiderDetail params={params} />
      </Suspense>
    </PageFrame>
  );
}
