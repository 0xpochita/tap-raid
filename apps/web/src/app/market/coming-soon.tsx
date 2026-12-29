import Link from "next/link";
import { SnowCap } from "../snow/snow-cap";

const promises = {
  Devnet:
    "Soon you can launch coins and join raids here with free test SOL. Until then, the docs show how a raid works, with a video of a real one.",
  Mainnet:
    "Raids with real money open after the game has been tested on devnet and the rules for each country are clear. Until then, the docs explain how it works.",
};

export function ComingSoon({ network }: { network: keyof typeof promises }) {
  return (
    <section className="flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-line bg-panel p-6">
      <div>
        <h2 className="text-2xl font-normal tracking-tight">{network} is coming soon</h2>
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
