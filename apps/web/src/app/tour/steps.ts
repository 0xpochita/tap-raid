export type TourStep = { target: string; fallback?: string; title: string; text: string };

export const homeTour: TourStep[] = [
  {
    target: "login",
    title: "Start with a wallet",
    text: "Quick play makes a test wallet in one tap. Or connect your own Solana wallet.",
  },
  {
    target: "leading-raid",
    fallback: "coins",
    title: "Pick a raid",
    text: "Every coin here is a real Meteora pool on devnet. Join one and help beat its boss.",
  },
  {
    target: "launch",
    title: "Or launch your own",
    text: "Name a coin, pick its face, and Krampus comes for it at once.",
  },
  {
    target: "profile",
    title: "See your record",
    text: "Your hits, raids and test SOL live here. It follows your wallet.",
  },
];

export const raidTour: TourStep[] = [
  {
    target: "board",
    title: "Every box is a price and a time",
    text: "Rows are the price, columns are 5 seconds each. 5.2x means your SOL becomes 5.2 times as much if the boss falls and you sell first. Santa is right now, and boxes open a little ahead of him.",
  },
  {
    target: "amount",
    title: "Choose your amount",
    text: "This is how much test SOL each tap spends. You can type your own too.",
  },
  {
    target: "strike",
    title: "Strike to buy now",
    text: "It buys the coin at the price right now and throws a snowball at Krampus. New here? This button logs you in and gets you free test SOL first.",
  },
  {
    target: "board",
    title: "Set a trap for later",
    text: "Tap a box ahead of Santa: higher, level or lower. If he touches it, you buy. He only drops when someone sells. If not, nothing is spent. Tap it again to cancel. Keep this page open.",
  },
  {
    target: "boss",
    title: "Bring Krampus down",
    text: "His health is what this launch still has to raise. The fee melts from 20% to 1% in 3 minutes.",
  },
  {
    target: "sell",
    title: "Sell whenever you like",
    text: "The button shows your profit or loss right now, fees included. Or set an auto sell: pick a row, and all your coins go when Santa gets there.",
  },
];
