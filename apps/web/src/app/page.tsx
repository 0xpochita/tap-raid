import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import elfRaid from "./landing/elf-raid.json";
import { PhosphorIcon } from "./landing/phosphor-icons";
import { RaidBackdrop } from "./landing/raid-backdrop";
import { SnowHill } from "./landing/snow-hill";
import { pathsOn } from "./market/format";
import { MeteoraCredit } from "./market/pool-badge";
import { SnowCap } from "./snow/snow-cap";

export const metadata: Metadata = {
  title: "Tap Raid | Every coin is a boss fight",
  description: "A token launch you play together, on a real Meteora bonding curve.",
};

const link =
  "flex items-center gap-1.5 rounded-full px-2.5 py-2 font-semibold hover:text-red sm:gap-2 sm:px-3";

function LandingHeader() {
  return (
    <header className="absolute inset-x-0 top-0 z-10 flex items-center justify-between p-4 sm:px-8 sm:py-5">
      <span className="rounded-full border border-line bg-panel px-4 py-2.5">
        <Image
          src="/logo.svg"
          alt="Tap Raid"
          width={134}
          height={30}
          priority
          unoptimized
          className="max-sm:w-24"
        />
      </span>
      <nav
        aria-label="Main"
        className="flex items-center rounded-full border border-line bg-panel px-1.5 py-1 text-sm whitespace-nowrap sm:text-base"
      >
        <Link href="/how-it-works" className={link}>
          <PhosphorIcon name="question" />
          How it works
        </Link>
        <Link href="/docs" className={link}>
          <PhosphorIcon name="book" />
          Docs
        </Link>
      </nav>
    </header>
  );
}

function PlayLinks() {
  return (
    <div className="flex flex-wrap items-center gap-3 text-lg font-semibold">
      <Link
        href={pathsOn("mainnet").home}
        className="relative rounded-full bg-red px-8 py-3.5 text-panel hover:bg-red-deep"
      >
        <SnowCap size="wide" />
        Launch app
      </Link>
      <Link
        href={pathsOn("devnet").home}
        className="rounded-full bg-[url(/candy-stripe.svg)] p-[3px]"
      >
        <span className="block rounded-full bg-panel px-7 py-2.5 hover:text-red">Open demo</span>
      </Link>
    </div>
  );
}

export default function LandingPage() {
  return (
    <main className="relative flex h-dvh min-h-160 flex-col overflow-hidden">
      <LandingHeader />
      <div className="min-h-0 flex-1">
        <RaidBackdrop raid={elfRaid} />
      </div>
      <section className="relative -mt-16 sm:-mt-28">
        <SnowHill />
        <Image
          src="/mascots/tug-of-war.webp"
          alt="Santa and Krampus pulling on a sack of presents"
          width={1120}
          height={563}
          priority
          unoptimized
          className="absolute right-4 bottom-6 w-[42%] max-w-2xl max-lg:hidden xl:right-10 xl:w-[37%]"
        />
        <div className="bg-panel px-5 pb-6 sm:px-10 sm:pb-9 xl:px-16">
          <div className="flex flex-col items-start gap-5">
            <h1 className="text-5xl leading-none font-normal tracking-tight sm:text-7xl xl:text-6xl 2xl:text-7xl">
              Tap the price. <span className="text-red max-xl:block">Beat the boss.</span>
            </h1>
            <p className="max-w-md text-lg text-pretty text-muted">
              Krampus hides behind every new coin. The crowd buys together, each tap hits him, and
              the coin is launched when he falls.
            </p>
            <PlayLinks />
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
              <MeteoraCredit />
              <p>Above: the real ${elfRaid.symbol} raid, replayed from devnet</p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
