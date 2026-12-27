import Image from "next/image";

export type PoolKind = "DBC" | "DAMM v2";

const descriptions: Record<PoolKind, string> = {
  DBC: "Meteora Dynamic Bonding Curve",
  "DAMM v2": "Meteora DAMM v2 pool",
};

export function PoolBadge({ kind }: { kind: PoolKind }) {
  return (
    <span
      role="img"
      aria-label={descriptions[kind]}
      title={descriptions[kind]}
      className="inline-flex h-6 items-center gap-1.5 rounded-full border border-line bg-panel px-2 text-[11px] font-semibold whitespace-nowrap text-ink"
    >
      <Image src="/meteora.svg" alt="" width={12} height={13} unoptimized />
      {kind}
    </span>
  );
}

export function MeteoraCredit() {
  return (
    <a
      href="https://docs.meteora.ag/core-products/dbc/what-is-dbc"
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-2 text-sm text-muted hover:text-ink"
    >
      Simulates
      <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
        <Image src="/meteora.svg" alt="" width={18} height={20} unoptimized />
        Meteora
      </span>
      <span className="max-sm:hidden">Dynamic Bonding Curve</span>
      <span className="font-semibold text-ink sm:hidden">DBC</span>
    </a>
  );
}
