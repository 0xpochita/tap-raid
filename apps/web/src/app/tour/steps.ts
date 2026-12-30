import type { NetworkName } from "@/domain/network";

export type TourStep = { target: string; fallback?: string; title: string; text: string };

const words = {
  mainnet: {
    login: "Connect your own Solana wallet. It asks you to approve every tap, because this is real SOL.",
    pools: "Every coin here is a real Meteora pool on Solana mainnet. Join one and help beat its boss.",
    record: "Your hits and raids live here. They follow your wallet.",
    amount: "This is how much real SOL each tap spends. Start small. You can type your own amount too.",
    strike: "It buys the coin at the price right now and throws a snowball at Krampus. Your wallet asks you first.",
    trap: "Your wallet asks you at that moment, so keep this page open.",
    exit: "Your wallet asks you at that moment.",
  },
  devnet: {
    login: "Quick play makes a test wallet in one tap. Or connect your own Solana wallet.",
    pools: "Every coin here is a real Meteora pool on devnet. Join one and help beat its boss.",
    record: "Your hits, raids and test SOL live here. It follows your wallet.",
    amount: "This is how much test SOL each tap spends. You can type your own too.",
    strike: "It buys the coin at the price right now and throws a snowball at Krampus. New here? This button logs you in and gets you free test SOL first.",
    trap: "Keep this page open.",
    exit: "",
  },
};

export const homeTourOn = (network: NetworkName): TourStep[] => [
  {
    target: "login",
    title: "Start with a wallet",
    text: words[network].login,
  },
  {
    target: "leading-raid",
    fallback: "coins",
    title: "Pick a raid",
    text: words[network].pools,
  },
  {
    target: "launch",
    title: "Or launch your own",
    text: "Name a coin, pick its face, and Krampus comes for it at once.",
  },
  {
    target: "profile",
    title: "See your record",
    text: words[network].record,
  },
];

export const raidTourOn = (network: NetworkName): TourStep[] => [
  {
    target: "board",
    title: "Every box is a price and a time",
    text: "Rows are the price, columns are 5 seconds each. 5.2x means your SOL becomes 5.2 times as much if the boss falls and you sell first. Santa is right now, and boxes open a little ahead of him.",
  },
  {
    target: "amount",
    title: "Choose your amount",
    text: words[network].amount,
  },
  {
    target: "strike",
    title: "Strike to buy now",
    text: words[network].strike,
  },
  {
    target: "board",
    title: "Set a trap for later",
    text: `Tap a box ahead of Santa: higher, level or lower. If he touches it, you buy. He only drops when someone sells. If not, nothing is spent. Tap it again to cancel. ${words[network].trap}`,
  },
  {
    target: "boss",
    title: "Bring Krampus down",
    text: "His health is what this launch still has to raise. The fee melts from 20% to 1% in 3 minutes.",
  },
  {
    target: "sell",
    title: "Sell whenever you like",
    text: `The button shows your profit or loss right now, fees included. Or set an auto sell: pick a row, and all your coins go when Santa gets there. ${words[network].exit}`.trim(),
  },
];
