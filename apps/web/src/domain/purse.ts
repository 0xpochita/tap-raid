export const currencies = ["USDC", "SOL"] as const;
export type Currency = (typeof currencies)[number];

export type Purse = { raid: number } & Record<Currency, number>;

export type Trade = { currency: Currency; paid: number; received: number };

export type TradeProblem = "bad-amount" | "not-enough";

export function findTradeProblem(purse: Purse, { currency, paid, received }: Trade) {
  const isReal = [paid, received].every((amount) => Number.isFinite(amount) && amount > 0);
  if (!isReal) return "bad-amount" satisfies TradeProblem;
  return purse[currency] < paid ? ("not-enough" satisfies TradeProblem) : null;
}

export const payFor = (purse: Purse, { currency, paid }: Trade): Purse => ({
  ...purse,
  [currency]: purse[currency] - paid,
});
