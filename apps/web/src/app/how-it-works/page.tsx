import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageShell } from "../market/page-shell";
import { MeteoraCredit } from "../market/pool-badge";
import { SnowCap } from "../snow/snow-cap";

export const metadata: Metadata = { title: "How it works | Tap Raid" };

const steps = [
  {
    picture: "/raid-token.svg",
    title: "Get $RAID",
    text: "$RAID is the token you play with. Buy it with SOL or USDC. Every raid is paid in $RAID, so playing is what the token is for.",
  },
  {
    picture: "/coins/gift.webp",
    title: "Tap a box",
    text: "Rows are the price, columns are time. The number in a box is the least you get for 100 $RAID there. Pick an amount, then tap the glowing box to buy now, or a later box to set a trap. Tap the same box again to add more.",
  },
  {
    picture: "/coins/snow.webp",
    title: "Hit or miss",
    text: "If the price enters your box in time, you buy the coin. If it does not, nothing is bought and your $RAID comes back. A big tap stops at the top of its row and returns the rest.",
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
    "The launch fee starts at 20% and melts to 1% in 3 minutes. It makes rushing in at the first second expensive. Spending 100 $RAID at the start and selling at once returns about 64 $RAID.",
  ],
  [
    "What is $RAID for?",
    "It pays for every tap in every raid. Selling a coin gives you $RAID back. The price of $RAID can fall, and we promise no return from holding it.",
  ],
  [
    "Can I sell?",
    "Yes, at any time during a raid. Selling pushes the price down and heals the boss. The fee at that moment applies.",
  ],
  [
    "Who gains and who loses?",
    "Early buyers gain when later buyers push the price up, and later buyers can lose. A shown value is not cash until you sell, and not everyone can sell at the top.",
  ],
  [
    "What happens after the boss falls?",
    "In a real launch the coin would move to a normal Meteora pool. In this demo a new raid starts.",
  ],
  [
    "Is any of this real?",
    "No. Money, coins, prices and raiders are simulated in your browser. Traps stop working when you close the page.",
  ],
];

export default function HowItWorksPage() {
  return (
    <PageShell
      current="How it works"
      title="A token launch you play together"
      intro="Four steps, one boss, and no odds or random payouts."
    >
      <ol className="grid gap-x-4 gap-y-7 md:grid-cols-2 lg:grid-cols-4">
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
          href="/"
          className="relative rounded-full bg-red px-7 py-3.5 font-semibold text-panel hover:bg-red/85"
        >
          <SnowCap size="wide" />
          Find a live raid
        </Link>
      </div>
    </PageShell>
  );
}
