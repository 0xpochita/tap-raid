import type { Metadata } from "next";
import { Suspense } from "react";
import { describeCareers } from "@/application/career";
import type { NetworkName } from "@/domain/network";
import { loadRaids } from "../../load-raids";
import { NetworkDown } from "../../market/network-down";
import { PageIntro } from "../../market/page-shell";
import { RaiderCard } from "../../raiders/raider-card";
import { networkOf, networkParams } from "../../read-network";
import { RaidersSkeleton } from "../../skeleton";

export const metadata: Metadata = { title: "Raiders | Tap Raid" };

export const generateStaticParams = networkParams;

async function Raiders({ network }: { network: NetworkName }) {
  const raids = await loadRaids(network);
  if (!raids) return <NetworkDown network={network} />;
  const careers = describeCareers(raids);
  if (careers.length === 0) {
    return (
      <p className="rounded-2xl border border-line bg-panel p-6 text-muted">
        Nobody has hit a box yet. The first raider gets the top spot.
      </p>
    );
  }
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {careers.map((career, index) => (
        <li key={career.address}>
          <RaiderCard network={network} career={career} rank={index + 1} />
        </li>
      ))}
    </ul>
  );
}

export default async function RaidersPage({ params }: PageProps<"/[network]/raiders">) {
  const network = await networkOf(params);
  return (
    <>
      <PageIntro
        title="Meet the raiders"
        intro="Every wallet that hit a box in the latest raids here. Ranked by profit in percent, so a small wallet can beat a big one."
      />
      <Suspense fallback={<RaidersSkeleton />}>
        <Raiders network={network} />
      </Suspense>
    </>
  );
}
