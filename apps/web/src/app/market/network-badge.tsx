"use client";

import { networkLabels } from "@/domain/network";
import { useNetwork } from "../network";

const looks = {
  mainnet: { stripe: "bg-red", money: "Beta, real money" },
  devnet: { stripe: "bg-[url(/candy-stripe.svg)]", money: "Test money" },
};

export function NetworkBadge() {
  const network = useNetwork();
  const { stripe, money } = looks[network];
  return (
    <p className="flex h-8 shrink-0 items-center overflow-hidden rounded-lg border border-line bg-panel pr-2 text-[11px] sm:pr-2.5 sm:text-xs whitespace-nowrap text-muted">
      <span aria-hidden className={`mr-1.5 h-full w-2 sm:mr-2 ${stripe}`} />
      <span className="font-semibold text-ink">{networkLabels[network]}</span>
      <span className="ml-1.5 max-sm:hidden">{money}</span>
    </p>
  );
}
