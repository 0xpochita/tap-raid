import Link from "next/link";
import type { Career } from "@/application/career";
import { countOf, raiderPath } from "../market/format";
import { Avatar } from "../raid/avatar";
import { palette } from "../raid/palette";

export function RaiderCard({ career, rank }: { career: Career; rank: number }) {
  return (
    <Link
      href={raiderPath(career.address)}
      className="flex items-center gap-3 rounded-2xl border border-line bg-panel p-3 hover:border-red"
    >
      <Avatar avatar={career.avatar} size={56} ring={palette.line} />
      <div className="min-w-0 flex-1">
        <h2 className="truncate font-semibold">{career.name}</h2>
        <p className="truncate text-sm text-muted">
          {countOf(career.raids.length, "raid")}, {countOf(career.bossesDown, "boss", "bosses")} down
        </p>
        <p className="text-xs text-muted">Number {rank}</p>
      </div>
      <p className="text-right text-xs text-muted">
        <span className="block text-xl tracking-tight text-ink">{career.hits}</span>
        hits
      </p>
    </Link>
  );
}
