import { ExchangeError } from "@/application/exchange";
import type { RaidExchange } from "@/application/exchange";
import type { LiveRaidGateway, Refusal } from "@/application/live-raid";

const problems: Partial<Record<Refusal, string>> = {
  "no-cash": "Not enough SOL. Leave a little for network fees",
  price: "The price moved. Try again",
};

export const liveExchange = (gateway: LiveRaidGateway): RaidExchange => ({
  accepts: ["SOL"],
  isDemo: false,
  presets: { SOL: [0.005, 0.01, 0.02, 0.04] },
  quote: (_, sol) => gateway.quotePlayToken(sol),
  buy: async (_, sol) => {
    const before = await gateway.balance();
    const outcome = await gateway.buyPlayToken(sol);
    if (outcome.status === "refused") {
      throw new ExchangeError(problems[outcome.reason] ?? "Devnet did not take the purchase");
    }
    const after = await gateway.balance();
    return {
      received: Math.max(0, after.raid - before.raid),
      receipt: gateway.explore("tx", outcome.signature),
    };
  },
});
