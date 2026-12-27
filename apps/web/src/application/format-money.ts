import type { Unit } from "../domain/money.ts";

const SOL_DIGITS = 4;

const trimZeros = (text: string) => text.replace(/\.?0+$/, "");

export const formatAmount = (amount: number, unit: Unit) =>
  unit === "USD"
    ? `$${amount.toFixed(2).replace(".00", "")}`
    : trimZeros(amount.toFixed(SOL_DIGITS)) || "0";

export const formatMoney = (amount: number, unit: Unit) =>
  unit === "USD" ? formatAmount(amount, unit) : `${formatAmount(amount, unit)} SOL`;

export const formatValue = (amount: number, unit: Unit) =>
  unit === "USD" ? `$${Math.round(amount)}` : amount.toFixed(3);
