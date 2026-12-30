"use client";

import { AnimatePresence } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { solStakes } from "@/domain/money";
import { betaStore } from "@/infrastructure/beta-store";
import { Dialog } from "../dialog";
import { SnowCap } from "../snow/snow-cap";
import { pathsOn } from "./format";
import { useBetaRead } from "./use-beta";

const SHIPMAS = "https://meteco.xyz/shipmas";

const ShipmasCredit = () => (
  <a
    href={SHIPMAS}
    target="_blank"
    rel="noreferrer"
    className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-2xl bg-ink px-4 py-3 text-sm text-panel hover:underline"
  >
    <span>Built for Shipmas</span>
    <Image
      src="/meteora-ecosystem.webp"
      alt="Meteora Ecosystem"
      width={148}
      height={24}
      unoptimized
    />
  </a>
);

const warnings = [
  "Every tap spends real SOL, and you can lose all of it.",
  "The game is not audited. Something may break or answer slowly.",
  `Start with the smallest tap, ${solStakes.smallest} SOL, from a wallet with a small balance.`,
];

export function BetaNotice() {
  const isOpen = !useBetaRead();
  const close = () => betaStore.write(true);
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
          <ShipmasCredit />
        </Dialog>
      )}
    </AnimatePresence>
  );
}
