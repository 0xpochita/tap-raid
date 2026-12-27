import type { DemoRates } from "@/application/purse";
import { DEMO_PRICE_USD } from "@/domain/play-token";

const DEMO_SOL_USD = 150;

export const demoRates: DemoRates = {
  USDC: 1 / DEMO_PRICE_USD,
  SOL: DEMO_SOL_USD / DEMO_PRICE_USD,
};
