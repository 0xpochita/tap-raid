import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { describeCareers } from "@/application/career";
import type { NetworkName } from "@/domain/network";
import { exploreOn } from "@/infrastructure/explorer";
import { loadRaids } from "../load-raids";
import { pathsOn } from "../market/format";
import { NetworkDown } from "../market/network-down";
import { RaidRecords, RecordBanner, RowChart } from "./record-parts";
import { RaiderSkeleton } from "../skeleton";

type RaiderPageProps = { network: NetworkName; params: Promise<{ address: string }> };

async function RaiderDetail({ network, params }: RaiderPageProps) {
  const { address } = await params;
  const raids = await loadRaids(network);
  if (!raids) return <NetworkDown network={network} />;
  const careers = describeCareers(raids);
  const place = careers.findIndex((career) => career.address === address);
  if (place < 0) notFound();
  const career = careers[place];
  return (
    <>
      <Link
        href={pathsOn(network).raiders}
        className="-mb-3 self-start text-sm font-semibold text-muted hover:text-red"
      >
        Back to all raiders
      </Link>
      <RecordBanner career={career} name={career.name} rank={place + 1}>
        <a
          href={exploreOn(network, "account", address)}
          target="_blank"
          rel="noreferrer"
          className="underline"
        >
          See this wallet on Solscan
        </a>
      </RecordBanner>
      <RowChart rowHits={career.rowHits} />
      <RaidRecords network={network} raids={career.raids} />
    </>
  );
}

export function RaiderPage({ network, params }: RaiderPageProps) {
  return (
    <Suspense fallback={<RaiderSkeleton />}>
      <RaiderDetail network={network} params={params} />
    </Suspense>
  );
}
