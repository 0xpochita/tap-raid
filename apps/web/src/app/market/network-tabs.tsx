"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { ComingSoon } from "./coming-soon";

const tabs = ["Devnet", "Mainnet"] as const;
type Tab = (typeof tabs)[number];

type NetworkTabsProps = { isDevnetOpen: boolean; children: ReactNode };

export function NetworkTabs({ isDevnetOpen, children }: NetworkTabsProps) {
  const [current, setCurrent] = useState<Tab>("Devnet");
  return (
    <section data-tour="coins" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div
          role="tablist"
          aria-label="Network"
          className="flex gap-1 rounded-full border border-line bg-panel p-1"
        >
          {tabs.map((tab) => (
            <button
              key={tab}
              role="tab"
              aria-selected={tab === current}
              onClick={() => setCurrent(tab)}
              className="h-10 rounded-full px-5 font-semibold text-muted hover:text-ink aria-selected:bg-red aria-selected:text-panel"
            >
              {tab}
            </button>
          ))}
        </div>
        {current === "Devnet" && isDevnetOpen && (
          <p className="text-muted">Real Meteora pools on Solana, paid with test SOL.</p>
        )}
      </div>
      {current === "Devnet" ? children : <ComingSoon network="Mainnet" />}
    </section>
  );
}
