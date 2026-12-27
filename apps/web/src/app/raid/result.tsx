import { motion } from "motion/react";
import Image from "next/image";
import { formatMoney } from "@/application/format-money";
import type { RaidSnapshot } from "@/application/raid-session";
import { CROWD_SIZE } from "@/application/crowd";
import { SnowCap } from "../snow/snow-cap";
import { MeteoraCredit } from "../market/pool-badge";
import { fade, popUp } from "../motion";
import { Boss } from "./boss";
import { formatTokens } from "./draw-board";
import { Avatar } from "./avatar";
import { palette } from "./palette";

type ResultProps = { snapshot: RaidSnapshot; symbol: string; onRestart: () => void };

export function Result({ snapshot, symbol, onRestart }: ResultProps) {
  const { wallet, bestChain, avatar, restartIn } = snapshot;
  const averagePrice =
    wallet.tokens > 0 ? formatMoney((wallet.spent / wallet.tokens) * 1e6, "USD") : "-";
  const stats = [
    ["Your tokens", `${formatTokens(wallet.tokens)} ${symbol}`],
    ["Average per 1M", averagePrice],
    ["Paper value", formatMoney(wallet.value, "USD")],
    ["Hits / misses", `${wallet.hits} / ${wallet.misses}`],
    ["Longest chain", `x${bestChain}`],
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
          <div className="flex flex-wrap justify-center" aria-label="Group photo">
            <Avatar avatar={avatar} size={44} ring={palette.red} hasHat />
            {Array.from({ length: CROWD_SIZE }, (_, index) => (
              <Avatar
                key={index}
                avatar={index}
                size={30}
                ring={palette.line}
              />
            ))}
          </div>
          <p className="text-xs text-muted">
            You and {CROWD_SIZE} simulated BOT raiders. Token logos are decoration, not
            endorsement.
          </p>
          <dl className="w-full divide-y divide-line text-sm">
            {stats.map(([label, value]) => (
              <div key={label} className="flex justify-between py-2">
                <dt className="text-muted">{label}</dt>
                <dd className="font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
          <button
            onClick={onRestart}
            className="relative h-13 w-full rounded-full bg-red font-semibold text-panel"
          >
            <SnowCap size="wide" />
            Raid again ({restartIn})
          </button>
          <MeteoraCredit />
      </motion.div>
    </motion.section>
  );
}
