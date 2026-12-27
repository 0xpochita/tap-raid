import Link from "next/link";
import type { Career } from "@/application/career";
import { Avatar } from "../raid/avatar";
import { palette } from "../raid/palette";

export const percent = (share: number) => `${Math.round(share * 100)}%`;

export function BotTag() {
  return (
    <span className="rounded-full border border-current px-1.5 py-0.5 text-[10px] font-semibold opacity-80">
      BOT
    </span>
  );
}

export function RaiderCard({ career }: { career: Career }) {
  return (
    <Link
      href={`/raiders/${career.slug}`}
      className="flex items-center gap-3 rounded-2xl border border-line bg-panel p-3 hover:border-red"
    >
      <Avatar avatar={career.avatar} size={56} ring={palette.line} />
      <div className="min-w-0 flex-1">
        <h2 className="flex items-center gap-1.5 font-semibold">
          <span className="truncate">{career.name}</span>
          <BotTag />
        </h2>
        <p className="truncate text-sm text-muted">{career.style}</p>
        <p className="text-xs text-muted">
          {career.hits} hits in {career.raids.length} raids
        </p>
      </div>
      <p className="text-right text-xs text-muted">
        <span className="block text-xl tracking-tight text-ink">{percent(career.accuracy)}</span>
        hit rate
      </p>
    </Link>
  );
}
