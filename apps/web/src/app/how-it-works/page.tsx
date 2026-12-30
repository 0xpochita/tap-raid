import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { homeNetwork } from "@/infrastructure/meteora/network-settings";
import { pathsOn } from "../market/format";
import { PageShell } from "../market/page-shell";
import { MeteoraCredit } from "../market/pool-badge";
import { SnowCap } from "../snow/snow-cap";

export const metadata: Metadata = { title: "How it works | Tap Raid" };

const steps = [
  {
    picture: "/coins/gift.webp",
    title: "Tap a box",
    text: "Rows are the price, columns are time. 5.2x in a box means your SOL there becomes 5.2 times as much if the boss falls and you sell first. Pick an amount, then strike to buy now, or tap a box ahead of Santa to set a trap. Tap the same box again to cancel. Keep the page open while a trap waits.",
  },
  {
    picture: "/coins/snow.webp",
    title: "Hit or miss",
    text: "If the price enters your box in time, you buy the coin. If it does not, nothing is bought and your money comes back. A big tap stops at the top of its row and returns the rest.",
  },
  {
    picture: "/mascots/krampus-furious.webp",
    title: "Beat Krampus",
    text: "His health is what the launch still has to raise. Every buy hurts him, every sale heals him. Ice rows need the whole crowd.",
  },
];

const facts = [
  [
    "Why is there a fee?",
    "The launch fee starts at 20% and melts to 1% in 3 minutes. It makes rushing in at the first second expensive. Spending 0.01 SOL at the start and selling at once returns about 0.0064 SOL.",
  ],
  [
    "What do I pay with?",
    "SOL. Every tap buys the coin of that raid straight from its Meteora pool. On mainnet that is real SOL from your own wallet. In the devnet demo it is free test money. Market caps are shown in dollars at the SOL price of the moment.",
  ],
  [
    "What is an opening buy?",
    "The coin's creator can buy the first 3 rows while launching. The raid then starts in row 4, with boxes below Santa from the first second. The creator holds the cheapest coins and may sell them, so check the first box of a raid.",
  ],
  [
    "Can I sell?",
    "Yes, at any time during a raid. Or set an auto sell: pick a row, and all your coins are sold when Santa gets there. Selling pushes the price down and heals the boss. The fee at that moment applies, and another raider may sell just before you.",
  ],
  [
    "Who gains and who loses?",
    "It is raider against raider. Early buyers gain when later buyers push the price up, and later buyers can lose. The x in a box is not a promise: every sale lowers the price, so whoever sells first gets the most.",
  ],
  [
    "What happens after the boss falls?",
    "The coin moves to a normal Meteora DAMM v2 pool, with its liquidity locked for good. In the demo the game does that on its own. On mainnet one raider presses the button and pays the network cost. Then anyone can trade the coin there, and you can sell yours.",
  ],
  [
    "Is any of this real?",
    "Yes. The pools, coins and trades are real transactions on Solana. On mainnet they cost real SOL, and you can lose all of it. In the devnet demo the SOL has no value. The game is not audited.",
  ],
];

export default function HowItWorksPage() {
  return (
    <PageShell
      network={homeNetwork()}
      current="How it works"
      title="A token launch you play together"
      intro="Three steps, one boss, and no odds or random payouts."
    >
      <ol className="grid gap-x-4 gap-y-7 md:grid-cols-3">
        {steps.map(({ picture, title, text }, index) => (
          <li
            key={title}
            className="relative flex flex-col gap-3 rounded-2xl border border-line bg-panel p-5 pt-10"
          >
            <SnowCap />
            <Image src={picture} alt="" width={72} height={72} unoptimized />
            <h2 className="text-2xl font-normal tracking-tight">
              {index + 1}. {title}
            </h2>
            <p className="text-pretty text-muted">{text}</p>
          </li>
        ))}
      </ol>
      <section className="rounded-2xl border border-line bg-panel px-5">
        <h2 className="sr-only">Questions</h2>
        <dl className="divide-y divide-line">
          {facts.map(([question, answer]) => (
            <div key={question} className="grid gap-1 py-4 md:grid-cols-[16rem_1fr]">
              <dt className="font-semibold">{question}</dt>
              <dd className="text-pretty text-muted">{answer}</dd>
            </div>
          ))}
        </dl>
      </section>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <MeteoraCredit />
        <Link
          href={pathsOn(homeNetwork()).home}
          className="relative rounded-full bg-red px-7 py-3.5 font-semibold text-panel"
        >
          <SnowCap size="wide" />
          Find a live raid
        </Link>
      </div>
    </PageShell>
  );
}
