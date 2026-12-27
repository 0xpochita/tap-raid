import { startingPurse } from "@/application/purse";
import { createBrowserStore, isObject } from "./browser-store";

const amountOr = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : fallback;

export const purseStore = createBrowserStore("tap-raid-purse", startingPurse, (saved) =>
  isObject(saved)
    ? {
        raid: amountOr(saved.raid, startingPurse.raid),
        USDC: amountOr(saved.USDC, startingPurse.USDC),
        SOL: amountOr(saved.SOL, startingPurse.SOL),
      }
    : startingPurse,
);
