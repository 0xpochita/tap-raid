"use client";

import { betaStore } from "@/infrastructure/beta-store";

export const BetaButton = () => (
  <button
    onClick={() => betaStore.write(false)}
    className="h-10 self-start rounded-full border border-red bg-panel px-4 text-sm font-semibold text-red hover:bg-red hover:text-panel"
  >
    Beta: read this first
  </button>
);
