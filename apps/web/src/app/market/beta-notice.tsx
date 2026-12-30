"use client";

import { AnimatePresence } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { solStakes } from "@/domain/money";
import { Dialog } from "../dialog";
import { SnowCap } from "../snow/snow-cap";
import { useTour } from "../tour/use-tour";
import { pathsOn } from "./format";

const warnings = [
  "Every tap spends real SOL, and you can lose all of it.",
  "The game is not audited. Something may break or answer slowly.",
  `Start with the smallest tap, ${solStakes.smallest} SOL, from a wallet with a small balance.`,
];

export function BetaNotice() {
  const { isOpen, close } = useTour("beta");
  return (
    <AnimatePresence>
      {isOpen && (
        <Dialog key="beta" title="Mainnet is still in beta" onClose={close}>
          <div className="flex items-center gap-4">
            <Image src="/mascots/krampus-taunting.webp" alt="" width={96} height={96} unoptimized />
            <p className="text-pretty text-muted">
              This is an early version with real money. Please read this before you play.
            </p>
          </div>
          <ul className="my-4 flex list-disc flex-col gap-2 rounded-2xl bg-snow py-4 pr-4 pl-9 marker:text-red">
            {warnings.map((warning) => (
              <li key={warning} className="text-pretty">
                {warning}
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-2">
            <button
              onClick={close}
              className="relative h-12 rounded-full bg-red font-semibold text-panel"
            >
              <SnowCap size="wide" />
              I understand
            </button>
            <Link
              href={pathsOn("devnet").home}
              className="grid h-12 place-items-center rounded-full border border-line font-semibold hover:border-red"
            >
              Play the free demo instead
            </Link>
          </div>
        </Dialog>
      )}
    </AnimatePresence>
  );
}
