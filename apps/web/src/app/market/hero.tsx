import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { formatMoney } from "@/application/format-money";
import type { Coin } from "@/domain/coin";
import type { NetworkName } from "@/domain/network";
import { SnowCap } from "../snow/snow-cap";
import { Snowfall } from "../snow/snowfall";
import { HomeTour } from "../tour/home-tour";
import { pathsOn } from "./format";
import { MeteoraCredit } from "./pool-badge";

type StatProps = { picture: string; value: string; label: string };

function Stat({ picture, value, label }: StatProps) {
  return (
    <div className="flex items-center gap-2.5 rounded-2xl bg-panel py-2 pr-4 pl-2">
      <Image src={picture} alt="" width={40} height={40} unoptimized />
      <div className="flex flex-col-reverse">
        <dt className="text-xs text-muted">{label}</dt>
        <dd className="text-lg leading-tight font-bold text-ink">{value}</dd>
      </div>
    </div>
  );
}

export function HeroStats({ coins }: { coins: Coin[] }) {
  const volume = coins.reduce((total, coin) => total + coin.volume, 0);
  const finished = coins.filter((coin) => coin.isOver).length;
  return (
    <dl className="flex flex-wrap gap-2">
      <Stat picture="/coins/gift.webp" value={String(coins.length)} label={coins.length === 1 ? "coin" : "coins"} />
      <Stat
        picture="/mascots/krampus-defeated-small.webp"
        value={String(finished)}
        label={finished === 1 ? "boss down" : "bosses down"}
      />
      <Stat picture="/coins/sleigh.webp" value={formatMoney(volume, "SOL")} label="volume" />
    </dl>
  );
}

const mainButton =
  "relative rounded-full bg-panel px-7 py-3.5 text-lg font-semibold text-red hover:bg-snow";

function PlayButtons({ network }: { network: NetworkName }) {
  return (
    <>
      <Link href={pathsOn(network).launch} data-tour="launch" className={mainButton}>
        <SnowCap size="wide" />
        Launch coin
      </Link>
      <HomeTour />
    </>
  );
}

function ReadButtons() {
  return (
    <>
      <Link href="/docs" className={mainButton}>
        <SnowCap size="wide" />
        Read the docs
      </Link>
      <Link
        href="/how-it-works"
        className="rounded-full bg-[url(/candy-stripe.svg)] p-[3px] text-lg font-semibold text-ink"
      >
        <span className="block rounded-full bg-panel px-6 py-2.5 hover:text-red">How it works</span>
      </Link>
    </>
  );
}

type HeroProps = { network: NetworkName; isOpen: boolean; children: ReactNode };

export function Hero({ network, isOpen, children }: HeroProps) {
  return (
    <section className="relative">
      <div className="relative overflow-hidden rounded-3xl bg-red text-panel xl:min-h-80">
        <div className="relative isolate mt-2 ml-auto w-full sm:max-w-xl xl:absolute xl:right-0 xl:bottom-0 xl:mt-0 xl:h-full xl:w-auto xl:max-w-none">
          <Image
            src="/hero-hill.svg"
            alt=""
            width={640}
            height={300}
            priority
            unoptimized
            className="relative -z-20 w-full xl:h-full xl:w-auto"
          />
          <picture>
            <source media="(max-width: 639px)" srcSet="/mascots/tug-of-war-small.webp" />
            <Image
              src="/mascots/tug-of-war.webp"
              alt="Santa and Krampus pulling on a sack of presents"
              width={1120}
              height={563}
              loading="eager"
              fetchPriority="high"
              unoptimized
              className="absolute right-[2%] bottom-[5%] -z-20 w-[76%]"
            />
          </picture>
          <div className="absolute inset-y-0 right-0 left-0 xl:left-[46%]">
            <Snowfall position="absolute" />
          </div>
        </div>
        <div className="relative flex max-w-xl flex-col items-start gap-4 p-6 pt-10 sm:p-9 sm:pt-12">
          <h1 className="text-5xl leading-none font-normal tracking-tight text-balance sm:text-6xl">
            Every coin is a boss fight
          </h1>
          <p className="max-w-sm text-lg text-pretty">
            Krampus stole the presents. Pick a coin, tap the board, and pull them back.
          </p>
          {children}
          <div className="flex flex-wrap items-center gap-3">
            {isOpen ? <PlayButtons network={network} /> : <ReadButtons />}
          </div>
          <span className="inline-flex rounded-full bg-panel px-3.5 py-1.5">
            <MeteoraCredit />
          </span>
        </div>
      </div>
      <SnowCap />
    </section>
  );
}
