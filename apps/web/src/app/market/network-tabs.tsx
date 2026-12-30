import Link from "next/link";
import type { ReactNode } from "react";
import { networks } from "@/domain/network";
import type { NetworkName } from "@/domain/network";
import { BetaButton } from "./beta-button";
import { pathsOn } from "./format";

const tabs: Record<NetworkName, { label: string; money: string }> = {
  mainnet: { label: "Mainnet", money: "Real Meteora pools, paid with real SOL. You can lose it." },
  devnet: { label: "Devnet demo", money: "The same game, played with free test SOL." },
};

type NetworkTabsProps = { network: NetworkName; isOpen: boolean; children: ReactNode };

export function NetworkTabs({ network, isOpen, children }: NetworkTabsProps) {
  return (
    <section data-tour="coins" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <nav
          aria-label="Network"
          className="flex gap-1 rounded-full border border-line bg-panel p-1"
        >
          {networks.map((name) => (
            <Link
              key={name}
              href={pathsOn(name).home}
              scroll={false}
              aria-current={name === network ? "page" : undefined}
              className="grid h-10 place-items-center rounded-full px-5 font-semibold text-muted hover:text-ink aria-[current=page]:bg-red aria-[current=page]:text-panel"
            >
              {tabs[name].label}
            </Link>
          ))}
        </nav>
        {isOpen && <p className="text-muted">{tabs[network].money}</p>}
        {isOpen && network === "mainnet" && <BetaButton />}
      </div>
      {children}
    </section>
  );
}
