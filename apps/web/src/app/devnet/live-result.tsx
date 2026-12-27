import { motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { formatRaid } from "@/application/format-raid";
import type { LiveRaidState } from "@/application/live-raid";
import type { RaidSnapshot } from "@/application/raid-session";
import { formatClock } from "../market/format";
import { fade, popUp } from "../motion";
import { Boss } from "../raid/boss";
import { formatTokens } from "../raid/draw-board";
import { SnowCap } from "../snow/snow-cap";

type LiveResultProps = {
  state: LiveRaidState;
  snapshot: RaidSnapshot;
  raiders: number;
  explore: (address: string) => string;
};

export function LiveResult({ state, snapshot, raiders, explore }: LiveResultProps) {
  const { wallet } = snapshot;
  const { symbol, normalPool, pool, finishedAt, startedAt } = state;
  const stats = [
    ["Raiders", String(raiders)],
    ["Time", finishedAt ? formatClock(finishedAt - startedAt) : "-"],
    ["Your coins", `${formatTokens(wallet.tokens)} ${symbol}`],
    ["You spent", formatRaid(wallet.spent)],
    ["Hits / misses", `${wallet.hits} / ${wallet.misses}`],
  ];
  return (
    <motion.section
      {...fade}
      role="dialog"
      aria-label="Raid result"
      className="absolute inset-0 grid place-items-center overflow-y-auto bg-snow/90 p-4 pt-20"
    >
      <motion.div
        {...popUp}
        className="flex w-full max-w-md flex-col items-center gap-4 rounded-3xl border border-line bg-panel p-5 text-center">
        <div className="flex items-end gap-3">
          <Image src="/mascots/santa-cheer.webp" alt="Santa" width={128} height={128} unoptimized />
          <div className="size-20">
            <Boss mood="defeated" />
          </div>
        </div>
        <h2 className="text-2xl font-normal tracking-tight">Santa got the presents back</h2>
        <p className="text-pretty text-muted">
          {normalPool
            ? `$${symbol} now trades in a normal Meteora DAMM v2 pool on devnet.`
            : `The raid is won. $${symbol} is waiting to move to a normal Meteora pool.`}
        </p>
        <dl className="w-full divide-y divide-line text-sm">
          {stats.map(([label, value]) => (
            <div key={label} className="flex justify-between py-2">
              <dt className="text-muted">{label}</dt>
              <dd className="font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
        <a
          href={explore(normalPool ?? pool)}
          target="_blank"
          rel="noreferrer"
          className="flex h-12 w-full items-center justify-center rounded-full border border-line font-semibold hover:border-red"
        >
          {normalPool ? "See the DAMM v2 pool" : "See the raid pool"}
        </a>
        <Link
          href="/"
          className="relative flex h-13 w-full items-center justify-center rounded-full bg-red font-semibold text-panel hover:bg-red/85"
        >
          <SnowCap size="wide" />
          Find another raid
        </Link>
      </motion.div>
    </motion.section>
  );
}
