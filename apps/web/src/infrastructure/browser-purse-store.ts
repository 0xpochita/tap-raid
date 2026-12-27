import { startingPurse } from "@/application/purse";
import { currencies } from "@/domain/money";
import { createBrowserStore, isObject } from "./browser-store";

const amountOr = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : fallback;

export const purseStore = createBrowserStore("tap-raid-purse", startingPurse, (saved) =>
  isObject(saved)
    ? {
        USDC: amountOr(saved.USDC, startingPurse.USDC),
        SOL: amountOr(saved.SOL, startingPurse.SOL),
        pay: currencies.find((currency) => currency === saved.pay) ?? startingPurse.pay,
      }
    : startingPurse,
);
