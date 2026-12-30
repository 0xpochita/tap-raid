import Link from "next/link";
import { networkLabels } from "@/domain/network";
import type { NetworkName } from "@/domain/network";
import { SnowCap } from "../snow/snow-cap";

const promises: Record<NetworkName, string> = {
  devnet:
    "Soon you can launch coins and join raids here with free test SOL. Until then, the docs show how a raid works, with a video of a real one.",
  mainnet:
    "Soon you can launch coins and join raids here with real SOL. Until then, the docs show how a raid works, with a video of a real one.",
};

export function ComingSoon({ network }: { network: NetworkName }) {
  return (
    <section className="flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-line bg-panel p-6">
      <div>
        <h2 className="text-2xl font-normal tracking-tight">
          {networkLabels[network]} is coming soon
        </h2>
        <p className="mt-2 max-w-xl text-pretty text-muted">{promises[network]}</p>
      </div>
      <Link
        href="/docs"
        className="relative grid h-12 place-items-center rounded-full bg-red px-7 font-semibold text-panel"
      >
        <SnowCap size="button" />
        Read the docs
      </Link>
    </section>
  );
}
