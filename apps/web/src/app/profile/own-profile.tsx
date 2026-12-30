"use client";

import { AnimatePresence } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Account } from "@/application/account";
import type { Career } from "@/application/career";
import { formatMoney } from "@/application/format-money";
import { PLAYER_AVATARS, playerAvatar, shortenAddress } from "@/application/raid-board";
import { avatarStore } from "@/infrastructure/avatar-store";
import { LoginDialog } from "../login/lazy-login-dialog";
import { useAccount } from "../login/use-account";
import { pathsOn } from "../market/format";
import { RaidAction } from "../market/raid-action";
import { useNetwork, useRaids } from "../network";
import { CurrencyMark } from "../purse/currency-mark";
import { Avatar } from "../raid/avatar";
import { palette } from "../raid/palette";
import { RaidRecords, RecordBanner, RowChart } from "../raiders/record-parts";
import { BannerSkeleton, Bone, Loading, RecordSkeleton } from "../skeleton";
import { SnowCap } from "../snow/snow-cap";
import { useAvatar } from "./use-avatar";

type Ranked = { career: Career; rank: number };

const nothingYet = { share: null, hits: 0, bossesDown: 0, titles: [], raids: [] };

function AvatarPicker({ chosen }: { chosen: number }) {
  return (
    <section className="rounded-2xl border border-line bg-panel p-5">
      <h2 className="text-2xl font-normal tracking-tight">Your avatar</h2>
      <p className="text-sm text-muted">It marks your boxes in every raid</p>
      <ul className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-8">
        {Array.from({ length: PLAYER_AVATARS }, (_, choice) => (
          <li key={choice}>
            <button
              onClick={() => avatarStore.write(choice)}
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

const card =
  "flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-panel p-5";

function Funds({ address }: { address: string }) {
  const raids = useRaids();
  const isDemo = useNetwork() === "devnet";
  const [balance, setBalance] = useState<number | null>(null);
  const [message, setMessage] = useState("Every tap spends SOL and buys the coin you raid.");
  const [isAsking, setIsAsking] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    raids.balance().then(
      (found) => {
        if (isCurrent) setBalance(found);
      },
      (error: unknown) => console.warn("The balance is not readable", error),
    );
    return () => {
      isCurrent = false;
    };
  }, [raids, address, isAsking]);

  const ask = async () => {
    setIsAsking(true);
    try {
      const outcome = await raids.fund();
      if (outcome.status === "done") setMessage("Test SOL arrived.");
      else {
        const hasEnough = outcome.reason === "nothing";
        setMessage(hasEnough ? "You still have enough to play." : "Solana is busy. Try again soon.");
      }
    } catch {
      setMessage("Solana is busy. Try again soon.");
    } finally {
      setIsAsking(false);
    }
  };

  return (
    <section className={card}>
      <div className="flex items-center gap-4">
        <CurrencyMark currency="SOL" size={48} />
        <div>
          <h2 className="text-2xl font-normal tracking-tight">
            {balance === null ? <Bone className="my-1 h-6 w-32" /> : formatMoney(balance, "SOL")}
          </h2>
          <p role="status" className="text-muted">{message}</p>
        </div>
      </div>
      {isDemo && (
        <button
          onClick={ask}
          disabled={isAsking}
          className="relative h-12 rounded-full bg-red px-6 font-semibold text-panel disabled:bg-muted"
        >
          <SnowCap size="button" />
          {isAsking ? "Asking..." : "Get test SOL"}
        </button>
      )}
    </section>
  );
}

function LoginFirst() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <section className={card}>
      <div>
        <h2 className="text-2xl font-normal tracking-tight">Login to see your record</h2>
        <p className="text-muted">It is read from Solana, so it follows your wallet.</p>
      </div>
      <button
        onClick={() => setIsOpen(true)}
        className="relative h-12 rounded-full bg-red px-7 font-semibold text-panel"
      >
        <SnowCap size="button" />
        Login
      </button>
      <AnimatePresence>
        {isOpen && <LoginDialog key="login" onClose={() => setIsOpen(false)} />}
      </AnimatePresence>
    </section>
  );
}

function OwnRecord({ account, avatar }: { account: Account; avatar: number }) {
  const raids = useRaids();
  const network = useNetwork();
  const { address } = account;
  const [found, setFound] = useState<Ranked | "loading" | null>("loading");

  useEffect(() => {
    let isCurrent = true;
    raids.career(address).then(
      (record) => {
        if (isCurrent) setFound(record);
      },
      (error: unknown) => {
        console.warn("Your record is not readable", error);
        if (isCurrent) setFound(null);
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [raids, address]);

  if (found === "loading") {
    return (
      <>
        <Loading label="Reading your record from Solana">
          <BannerSkeleton />
        </Loading>
        <Funds address={address} />
        <AvatarPicker chosen={avatar} />
        <RecordSkeleton />
      </>
    );
  }

  const career = found?.career ?? nothingYet;
  return (
    <>
      <RecordBanner
        career={{ ...career, avatar: playerAvatar(avatar) }}
        name="You"
        rank={found?.rank ?? null}
        hasHat
      >
        {shortenAddress(address)}, {account.name}
      </RecordBanner>
      <Funds address={address} />
      {!found && (
        <section className={card}>
          <div>
            <h2 className="text-2xl font-normal tracking-tight">No hits yet</h2>
            <p className="text-muted">Tap a box in a live raid and it shows up here.</p>
          </div>
          <Link href={pathsOn(network).home} className="group">
            <RaidAction />
          </Link>
        </section>
      )}
      <AvatarPicker chosen={avatar} />
      {found && <RowChart rowHits={found.career.rowHits} />}
      {found && <RaidRecords network={network} raids={found.career.raids} />}
    </>
  );
}

export function OwnProfile() {
  const { account } = useAccount();
  const avatar = useAvatar();
  if (account) return <OwnRecord key={account.address} account={account} avatar={avatar} />;
  return (
    <>
      <LoginFirst />
      <AvatarPicker chosen={avatar} />
    </>
  );
}
