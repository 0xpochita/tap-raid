import type { Unit } from "../domain/money.ts";

const SOL_DIGITS = 4;

const trimZeros = (text: string) => text.replace(/\.?0+$/, "");

export const formatAmount = (amount: number, unit: Unit) =>
  unit === "USD"
    ? `$${amount.toFixed(2).replace(".00", "")}`
    : trimZeros(amount.toFixed(SOL_DIGITS)) || "0";

export const formatMoney = (amount: number, unit: Unit) =>
  unit === "USD" ? formatAmount(amount, unit) : `${formatAmount(amount, unit)} SOL`;

export const formatMultiple = (multiple: number) => `${multiple.toFixed(1)}x`;

export const formatGain = (gain: number, unit: Unit) =>
  `${gain < 0 ? "Loss" : "Profit"} ${formatMoney(Math.abs(gain), unit)}`;

export function formatShare(share: number | null) {
  if (share === null) return "-";
  const percent = Math.round(share * 100);
  return percent > 0 ? `+${percent}%` : `${percent === 0 ? 0 : percent}%`;
}

const MILLION = 1_000_000;
const THOUSAND = 1_000;
const HUNDRED = 100;

function formatDollars(dollars: number) {
  if (dollars >= MILLION) return `$${(dollars / MILLION).toFixed(2)}M`;
  if (Math.round(dollars) >= THOUSAND) return `$${(dollars / THOUSAND).toFixed(1)}K`;
  return `$${dollars.toFixed(dollars >= HUNDRED ? 0 : 2)}`;
}

export const formatMarketCap = (sol: number, dollarsPerSol: number | null) =>
  dollarsPerSol === null ? sol.toFixed(3) : formatDollars(sol * dollarsPerSol);
