import type { Metadata } from "next";
import { raiderDirectory } from "@/infrastructure/mock-raider-directory";
import { PageShell } from "../market/page-shell";
import { Avatar } from "../raid/avatar";
import { palette } from "../raid/palette";

export const metadata: Metadata = { title: "Raiders | Tap Raid" };

export default function RaidersPage() {
  return (
    <PageShell
      current="Raiders"
      title="Meet the raiders"
      intro="Sorted by how often their taps hit, never by money. Open any live raid to follow one or copy their next taps."
    >
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {raiderDirectory.map((raider) => (
          <li
            key={raider.trader}
            className="flex items-center gap-3 rounded-2xl border border-line bg-panel p-3"
          >
            <Avatar avatar={raider.avatar} size={56} ring={palette.line} />
            <div className="min-w-0 flex-1">
              <h2 className="flex items-center gap-1.5 font-semibold">
                <span className="truncate">{raider.name}</span>
                <span className="rounded-full border border-line px-1.5 py-0.5 text-[10px] text-muted">
                  BOT
                </span>
              </h2>
              <p className="truncate text-sm text-muted">{raider.style}</p>
              <p className="text-xs text-muted">
                {raider.hits} hits in {raider.raids} raids
              </p>
            </div>
            <p className="text-right text-xs text-muted">
              <span className="block text-xl tracking-tight text-ink">
                {Math.round(raider.accuracy * 100)}%
              </span>
              hit rate
            </p>
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted">Every raider here is simulated for the demo.</p>
    </PageShell>
  );
}
