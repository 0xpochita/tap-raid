import Link from "next/link";
import { networkLabels } from "@/domain/network";
import type { NetworkName } from "@/domain/network";
import { pathsOn } from "../market/format";

const facts: Record<NetworkName, { look: string; money: string; other: NetworkName }> = {
  mainnet: { look: "border-red bg-red text-panel", money: "You pay with real SOL.", other: "devnet" },
  devnet: { look: "border-ink bg-panel text-ink", money: "You pay with free test SOL.", other: "mainnet" },
};

export function NetworkTag({ network }: { network: NetworkName }) {
  const { look, money, other } = facts[network];
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-snow p-2.5 pr-4">
      <span className={`rounded-full border-2 px-4 py-1 font-semibold ${look}`}>
        {networkLabels[network]}
      </span>
      <p className="font-semibold">{money}</p>
      <Link
        href={pathsOn(other).launch}
        className="text-sm font-semibold text-muted underline hover:text-red sm:ml-auto"
      >
        Switch to {networkLabels[other]}
      </Link>
    </div>
  );
}
