import { motion } from "motion/react";
import Image from "next/image";
import { formatGain, formatMoney, formatShare } from "@/application/format-money";
import type { RaidSnapshot } from "@/application/raid-board";
import { formatClock } from "../market/format";
import { fade, popUp } from "../motion";
import { Boss } from "../raid/boss";
import { formatTokens } from "../raid/draw-board";
import { SnowCap } from "../snow/snow-cap";

type LiveResultProps = {
  symbol: string;
  seconds: number;
  raiders: number;
  wallet: RaidSnapshot["wallet"];
};

export function LiveResult({ symbol, seconds, raiders, wallet }: LiveResultProps) {
  const stats = [
    ["Raiders", String(raiders)],
    ["Time", formatClock(seconds)],
    ["Your coins", `${formatTokens(wallet.tokens)} ${symbol}`],
    ["You paid for them", formatMoney(wallet.cost, "SOL")],
    ["If you sell now, about", formatMoney(wallet.sale.value, "SOL")],
    ["Your result", `${formatGain(wallet.sale.gain, "SOL")} (${formatShare(wallet.sale.share)})`],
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
        className="flex w-full max-w-md flex-col items-center gap-4 rounded-3xl border border-line bg-panel p-5 text-center"
      >
        <div className="flex items-end gap-3">
          <Image src="/mascots/santa-cheer.webp" alt="Santa" width={128} height={128} unoptimized />
          <div className="size-20">
            <Boss mood="defeated" />
          </div>
        </div>
        <h2 className="text-2xl font-normal tracking-tight">Santa got the presents back</h2>
        <dl className="w-full divide-y divide-line text-sm">
          {stats.map(([label, value]) => (
            <div key={label} className="flex justify-between py-2">
              <dt className="text-muted">{label}</dt>
              <dd className="font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
        <button
          onClick={() => window.location.reload()}
          className="relative h-13 w-full rounded-full bg-red font-semibold text-panel"
        >
          <SnowCap size="wide" />
          See the replay and your coins
        </button>
      </motion.div>
    </motion.section>
  );
}
