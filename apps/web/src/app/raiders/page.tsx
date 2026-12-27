import type { Metadata } from "next";
import { raiderDirectory } from "@/infrastructure/mock-raider-directory";
import { PageShell } from "../market/page-shell";
import { RaiderCard } from "./raider-card";

export const metadata: Metadata = { title: "Raiders | Tap Raid" };

export default function RaidersPage() {
  return (
    <PageShell
      current="Raiders"
      title="Meet the raiders"
      intro="Sorted by how often their taps hit, never by money. Open one to see their record and join them in a live raid."
    >
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {raiderDirectory.list().map((career) => (
          <li key={career.slug}>
            <RaiderCard career={career} />
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted">Every raider here is simulated for the demo.</p>
    </PageShell>
  );
}
