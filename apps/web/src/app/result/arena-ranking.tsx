import Link from "next/link";
import { formatShare } from "@/application/format-money";
import type { Victory } from "@/application/victory";
import type { NetworkName } from "@/domain/network";
import { countOf, pathsOn } from "../market/format";
import { Avatar } from "../raid/avatar";
import { palette } from "../raid/palette";

type ArenaRankingProps = { network: NetworkName; ranking: Victory["ranking"] };

export const ArenaRanking = ({ network, ranking }: ArenaRankingProps) => (
  <section>
    <h2 className="text-2xl font-normal tracking-tight">Arena ranking</h2>
    <p className="mb-3 text-muted">
      Ranked by profit in percent, so a small tap can beat a big one. Coins not sold in the raid
      count at the finish price.
    </p>
    <ol className="divide-y divide-line rounded-2xl border border-line bg-panel">
      {ranking.map(({ address, name, avatar, hits, share }, index) => (
        <li key={address}>
          <Link
            href={pathsOn(network).raider(address)}
            className="group flex items-center gap-3 px-3 py-2.5 sm:gap-4 sm:px-4"
          >
            <span className="w-6 text-center text-xl tracking-tight">{index + 1}</span>
            <Avatar avatar={avatar} size={44} ring={index === 0 ? palette.red : palette.line} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold group-hover:text-red">{name}</span>
              <span className="block text-sm text-muted">{countOf(hits, "hit")}</span>
            </span>
            <span className={`text-xl tracking-tight ${index === 0 ? "text-red" : ""}`}>
              {formatShare(share)}
            </span>
          </Link>
        </li>
      ))}
    </ol>
  </section>
);
