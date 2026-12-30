"use client";

import { betaStore } from "@/infrastructure/beta-store";
import { PhosphorIcon } from "../phosphor-icons";

export const BetaButton = () => (
  <button
    onClick={() => betaStore.write(false)}
    className="flex h-10 items-center gap-2 self-start rounded-full border border-red bg-panel pr-4 pl-3 text-sm font-semibold text-red hover:bg-red hover:text-panel"
  >
    <PhosphorIcon name="warning" />
    Beta: read this first
  </button>
);
