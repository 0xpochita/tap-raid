"use client";

import { useState } from "react";
import type { ReactNode } from "react";

const tabs = ["Devnet", "Mainnet"] as const;
type Tab = (typeof tabs)[number];

export function NetworkTabs({ children }: { children: ReactNode }) {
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
        {current === "Devnet" && (
          <p className="text-muted">Real Meteora pools on Solana, paid with test SOL.</p>
        )}
      </div>
      {current === "Devnet" ? (
        children
      ) : (
        <div className="rounded-2xl border border-line bg-panel p-6">
          <h2 className="text-2xl font-normal tracking-tight">Mainnet is not open yet</h2>
          <p className="mt-2 max-w-xl text-pretty text-muted">
            Raids with real money stay closed until the game has been tested on devnet and the
            rules for each country are clear. Nothing on this site can spend real money.
          </p>
        </div>
      )}
    </section>
  );
}
