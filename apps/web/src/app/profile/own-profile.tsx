"use client";

import Link from "next/link";
import { describeRecord } from "@/application/own-record";
import type { OwnRaid } from "@/application/own-record";
import { addTestFunds } from "@/application/purse";
import { PLAYER_AVATARS, playerAvatar } from "@/application/raid-session";
import { currencies } from "@/domain/money";
import { purseStore } from "@/infrastructure/browser-purse-store";
import { recordStore } from "@/infrastructure/browser-record-store";
import { CoinLogo } from "../market/coin-logo";
import { coinPath, countOf, percent } from "../market/format";
import { RaidAction } from "../market/raid-action";
import { CurrencyMark } from "../purse/currency-mark";
import { usePurse } from "../purse/use-purse";
import { Avatar } from "../raid/avatar";
import { palette } from "../raid/palette";
import { RecordBanner, RowChart } from "../raiders/record-parts";
import { SnowCap } from "../snow/snow-cap";
import { useOwnRecord } from "./use-own-record";

const SHOWN_RAIDS = 10;

const formatBalance = (amount: number) =>
  amount.toLocaleString("en-US", { maximumFractionDigits: 3 });

const playedOn = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

function AvatarPicker({ chosen }: { chosen: number }) {
  return (
    <section className="rounded-2xl border border-line bg-panel p-5">
      <h2 className="text-2xl font-normal tracking-tight">Your avatar</h2>
      <p className="text-sm text-muted">It marks your boxes in every raid</p>
      <ul className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-8">
        {Array.from({ length: PLAYER_AVATARS }, (_, choice) => (
          <li key={choice}>
            <button
              onClick={() => recordStore.write({ ...recordStore.read(), avatar: choice })}
              aria-label={`Avatar ${choice + 1}`}
              aria-pressed={choice === chosen}
              className="grid h-20 w-full place-items-center rounded-xl hover:bg-snow aria-pressed:bg-snow"
            >
              <Avatar
                avatar={playerAvatar(choice)}
                size={64}
                ring={choice === chosen ? palette.red : palette.line}
              />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function RaidEntry({ raid }: { raid: OwnRaid }) {
  const { name, symbol, picture, playedAt, titles, hits, misses } = raid;
  return (
    <>
      <CoinLogo picture={picture} size={48} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold group-hover:text-red">{name}</span>
        <span className="block truncate text-sm text-muted">
          {[`$${symbol}`, playedOn.format(playedAt), ...titles].join(", ")}
        </span>
      </span>
      <span className="text-right text-sm max-sm:hidden">
        {countOf(hits, "hit")}
        <span className="block text-muted">{countOf(misses, "miss", "misses")}</span>
      </span>
      <span className="w-14 text-right text-lg tracking-tight">
        {percent(hits / (hits + misses))}
      </span>
    </>
  );
}

function RaidHistory({ raids, listed }: { raids: OwnRaid[]; listed: string[] }) {
  const row = "flex items-center gap-3 p-3 sm:gap-4 sm:px-4";
  return (
    <section>
      <h2 className="mb-3 text-2xl font-normal tracking-tight">Latest raids</h2>
      <ul className="divide-y divide-line rounded-2xl border border-line bg-panel">
        {raids.slice(0, SHOWN_RAIDS).map((raid) => (
          <li key={raid.playedAt}>
            {listed.includes(raid.symbol) ? (
              <Link href={coinPath(raid.symbol)} className={`group ${row}`}>
                <RaidEntry raid={raid} />
              </Link>
            ) : (
              <div className={row}>
                <RaidEntry raid={raid} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function TestMoney() {
  const purse = usePurse();
  return (
    <section className="flex flex-wrap items-center gap-x-8 gap-y-5 rounded-2xl border border-line bg-panel p-5">
      <div className="min-w-56 flex-1">
        <h2 className="text-2xl font-normal tracking-tight">Test money</h2>
        <p className="text-muted">For practice raids. Every tap buys the coin you raid.</p>
      </div>
      <dl className="flex gap-6">
        {currencies.map((currency) => (
          <div key={currency} className="flex items-center gap-2.5">
            <CurrencyMark currency={currency} size={40} />
            <div className="flex flex-col-reverse">
              <dt className="text-xs text-muted">{currency}</dt>
              <dd className="text-2xl leading-tight tracking-tight">
                {formatBalance(purse[currency])}
              </dd>
            </div>
          </div>
        ))}
      </dl>
      <button
        onClick={() => purseStore.write(addTestFunds(purseStore.read()))}
        className="relative h-12 rounded-full bg-red px-6 font-semibold text-panel"
      >
        <SnowCap size="button" />
        Get more
      </button>
    </section>
  );
}

function FirstRaid() {
  return (
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-panel p-5">
      <div>
        <h2 className="text-2xl font-normal tracking-tight">No raids yet</h2>
        <p className="text-muted">Tap a box in a live raid and your hits show up here.</p>
      </div>
      <Link href="/" className="group">
        <RaidAction />
      </Link>
    </section>
  );
}

export function OwnProfile({ listed }: { listed: string[] }) {
  const saved = useOwnRecord();
  const record = describeRecord(saved);
  const hasPlayed = record.raids.length > 0;
  return (
    <>
      <RecordBanner
        avatar={record.avatar}
        hasHat
        name="You"
        titles={record.titles}
        rate={hasPlayed ? percent(record.accuracy) : "-"}
        rateNote="hit rate"
        hits={record.hits}
        misses={record.misses}
        raids={record.raids.length}
      >
        {record.style}. {record.about}.
      </RecordBanner>
      <TestMoney />
      {!hasPlayed && <FirstRaid />}
      <AvatarPicker chosen={saved.avatar} />
      {record.hits > 0 && <RowChart rowHits={record.rowHits} />}
      {hasPlayed && <RaidHistory raids={record.raids} listed={listed} />}
      <p className="text-sm text-muted">
        Your record and balance are saved only in this browser. Every raid is simulated, with no real money.
      </p>
    </>
  );
}
