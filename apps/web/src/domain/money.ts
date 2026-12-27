export const currencies = ["USDC", "SOL"] as const;
export type Currency = (typeof currencies)[number];

export type Unit = "USD" | "SOL";

export type Stakes = {
  unit: Unit;
  presets: number[];
  smallest: number;
  largest: number;
  lot: number;
};

export const dollarStakes: Stakes = {
  unit: "USD",
  presets: [1, 2, 5, 10, 25],
  smallest: 1,
  largest: 100,
  lot: 1,
};

export const solStakes: Stakes = {
  unit: "SOL",
  presets: [0.001, 0.002, 0.005, 0.01, 0.02],
  smallest: 0.001,
  largest: 0.05,
  lot: 0.001,
};

const WRITTEN_AMOUNT = /^\d+(?:[.,]\d+)?$/;
const DECIMALS: Record<Unit, number> = { USD: 2, SOL: 4 };

export const isStake = (amount: number, { smallest, largest }: Stakes) =>
  amount >= smallest && amount <= largest;

export function readStake(text: string, stakes: Stakes) {
  const written = text.trim().replace(/^\$/, "").replace(",", ".");
  const decimals = written.split(".")[1]?.length ?? 0;
  if (!WRITTEN_AMOUNT.test(written) || decimals > DECIMALS[stakes.unit]) return null;
  const amount = Number(written);
  return isStake(amount, stakes) ? amount : null;
}
