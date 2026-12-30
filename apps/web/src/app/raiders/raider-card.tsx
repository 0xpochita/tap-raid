import Link from "next/link";
import { formatShare } from "@/application/format-money";
import type { Career } from "@/application/career";
import type { NetworkName } from "@/domain/network";
import { countOf, pathsOn } from "../market/format";
import { Avatar } from "../raid/avatar";
import { palette } from "../raid/palette";

type RaiderCardProps = { network: NetworkName; career: Career; rank: number };

export function RaiderCard({ network, career, rank }: RaiderCardProps) {
  return (
    <Link
      href={pathsOn(network).raider(career.address)}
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
        <span className="block text-xl tracking-tight text-ink">{formatShare(career.share)}</span>
        {countOf(career.hits, "hit")}
      </p>
    </Link>
  );
}
