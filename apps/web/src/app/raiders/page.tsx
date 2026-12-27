import type { Metadata } from "next";
import { Suspense } from "react";
import { describeCareers } from "@/application/career";
import { loadRaids } from "../load-raids";
import { DevnetDown } from "../market/devnet-notes";
import { PageShell } from "../market/page-shell";
import { RaidersSkeleton } from "../skeleton";
import { RaiderCard } from "./raider-card";

export const metadata: Metadata = { title: "Raiders | Tap Raid" };

async function Raiders() {
  const raids = await loadRaids();
  if (!raids) return <DevnetDown />;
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
          <RaiderCard career={career} rank={index + 1} />
        </li>
      ))}
    </ul>
  );
}

export default function RaidersPage() {
  return (
    <PageShell
      current="Raiders"
      title="Meet the raiders"
      intro="Every wallet that hit a box in the latest devnet raids. Ranked by profit in percent, so a small wallet can beat a big one."
    >
      <Suspense fallback={<RaidersSkeleton />}>
        <Raiders />
      </Suspense>
    </PageShell>
  );
}
