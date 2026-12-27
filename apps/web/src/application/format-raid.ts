import { PLAY_TICKER } from "../domain/play-token.ts";

const THOUSAND = 1_000;
const MILLION = 1_000_000;

export const formatAmount = (amount: number) =>
  Math.floor(amount + 1e-6).toLocaleString("en-US");

export const formatRaid = (amount: number) => `${formatAmount(amount)} ${PLAY_TICKER}`;

export function shortenAmount(amount: number) {
  if (amount < THOUSAND) return String(Math.floor(amount + 1e-6));
  const [divisor, unit] = amount < MILLION ? [THOUSAND, "K"] : [MILLION, "M"];
  const scaled = amount / divisor;
  return `${Number(scaled.toFixed(scaled < 100 ? 1 : 0))}${unit}`;
}
