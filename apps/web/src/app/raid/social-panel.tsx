import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import Link from "next/link";
import { formatAmount, formatShare } from "@/application/format-money";
import type { RaidControls, RaidSnapshot } from "@/application/raid-board";
import type { Unit } from "@/domain/money";
import { countOf, pathsOn } from "../market/format";
import { popUp } from "../motion";
import { useNetwork } from "../network";
import { SnowCap } from "../snow/snow-cap";
import { Avatar } from "./avatar";
import { formatTokens } from "./draw-board";
import { palette } from "./palette";

type Social = RaidSnapshot["social"];
type Raiders = NonNullable<Social["raiders"]>;
type Profile = NonNullable<Social["profile"]>;
type Wallet = RaidSnapshot["wallet"];

const outcomes = { hit: "Hit", missed: "Missed, no purchase", waiting: "Waiting" };

function RaiderList({ raiders, session }: { raiders: Raiders; session: RaidControls }) {
  return (
    <ol className="divide-y divide-line">
      {raiders.people.map(({ trader, avatar, name, hits, share, isFollowing }, index) => (
        <li key={trader}>
          <button
            onClick={() => session.openRaider(trader)}
            className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-snow"
          >
            <span className="w-5 text-center font-semibold">{index + 1}</span>
            <Avatar avatar={avatar} size={40} ring={isFollowing ? palette.red : palette.line} />
            <span className="min-w-0 flex-1 text-sm">
              <span className="block truncate font-semibold">{name}</span>
              {isFollowing && <span className="block text-xs text-muted">Following</span>}
            </span>
            <span className="text-right text-xs text-muted">
              <span className="block text-base font-semibold text-ink">{formatShare(share)}</span>
              {countOf(hits, "hit")}
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}

type OwnActionsProps = {
  profile: Profile;
  wallet: Wallet;
  session: RaidControls;
  unit: Unit;
  onFund: () => void;
};

function OwnActions({ wallet, unit, onFund }: Pick<OwnActionsProps, "wallet" | "unit" | "onFund">) {
  const network = useNetwork();
  const money = [
    ["SOL to play", formatAmount(wallet.cash, unit)],
    ["Coins", formatTokens(wallet.tokens)],
    ["Worth now", formatAmount(wallet.value, unit)],
  ];
  return (
    <>
      <dl className="grid grid-cols-3 gap-2 rounded-2xl border border-line p-3 text-center">
        {money.map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse">
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      <button
        onClick={onFund}
        className="relative h-12 rounded-full bg-red text-sm font-semibold text-panel"
      >
        <SnowCap size="wide" />
        {network === "devnet" ? "Get test SOL" : "Show my wallet"}
      </button>
    </>
  );
}

type RaiderProfileProps = OwnActionsProps;

function RaiderProfile({ profile, wallet, session, unit, onFund }: RaiderProfileProps) {
  const network = useNetwork();
  const { trader, isFollowing, rowHits, recent, titles } = profile;
  const busiest = Math.max(1, ...rowHits);
  const stats = [
    ["Hits", profile.hits],
    [profile.isPlayer ? "Misses" : "Coins", profile.isPlayer ? profile.misses : formatTokens(profile.tokens)],
    ["Profit", formatShare(profile.share)],
  ];

  return (
    <div className="flex flex-col gap-4 px-2 pb-2">
      <div className="flex items-center gap-3">
        <Avatar
          avatar={profile.avatar}
          size={profile.isPlayer ? 76 : 64}
          ring={palette.red}
          hasHat={profile.isPlayer}
        />
        <div className="min-w-0">
          <h3 className="flex items-center gap-1.5 text-lg font-semibold">
            <span className="truncate">{profile.name}</span>
          </h3>
          <p className="text-sm text-muted">
            {profile.about}.
          </p>
        </div>
      </div>

      {titles.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {titles.map((title) => (
            <li
              key={title}
              className="rounded-full border border-red px-2.5 py-0.5 text-xs font-semibold text-red"
            >
              {title}
            </li>
          ))}
        </ul>
      )}

      {profile.isPlayer ? (
        <OwnActions wallet={wallet} unit={unit} onFund={onFund} />
      ) : (
        <>
          <div className="flex gap-2 pt-1">
            <button
              onClick={() => session.toggleFollow(trader)}
              aria-pressed={isFollowing}
              className="relative h-12 flex-1 rounded-full bg-red text-sm font-semibold text-panel"
            >
              <SnowCap size="button" />
              {isFollowing ? "Unfollow" : "Follow in this raid"}
            </button>
            <Link
              href={pathsOn(network).raider(profile.address)}
              className="grid h-12 flex-1 place-items-center rounded-full border border-line text-sm font-semibold hover:border-red"
            >
              Full record
            </Link>
          </div>
        </>
      )}

      <dl className="grid grid-cols-3 gap-2 text-center">
        {stats.map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse rounded-xl bg-snow py-2">
            <dt className="text-[11px] text-muted">{label}</dt>
            <dd className="font-semibold">{value}</dd>
          </div>
        ))}
      </dl>

      <div>
        <h4 className="mb-1.5 text-xs text-muted">Rows hit, 1 to {rowHits.length}</h4>
        <ol className="flex h-12 items-end gap-0.5">
          {rowHits.map((count, row) => (
            <li
              key={row}
              aria-label={`Row ${row + 1}: ${count} hits`}
              className={`min-h-1 flex-1 rounded-sm ${count > 0 ? "bg-red" : "bg-line"}`}
              style={{ height: `${Math.round((count / busiest) * 100)}%` }}
            />
          ))}
        </ol>
      </div>

      <div>
        <h4 className="mb-1 text-xs text-muted">Latest taps</h4>
        <ul className="divide-y divide-line text-sm">
          {recent.length === 0 && <li className="py-1.5 text-muted">No taps yet</li>}
          {recent.map(({ row, amount, status, placedAt }) => (
            <li key={`${placedAt}-${row}`} className="flex justify-between py-1.5">
              <span>
                Row {row + 1}{profile.isPlayer && `, ${formatAmount(amount, unit)}`}
              </span>
              <span className={status === "hit" ? "font-semibold text-red" : "text-muted"}>
                {outcomes[status]}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

type SocialPanelProps = {
  social: Social;
  wallet: Wallet;
  session: RaidControls;
  unit: Unit;
  onFund: () => void;
};

export const SocialPanel = (props: SocialPanelProps) => (
  <AnimatePresence>
    {(props.social.raiders ?? props.social.profile) && <OpenPanel key="social" {...props} />}
  </AnimatePresence>
);

function OpenPanel({ social, wallet, session, unit, onFund }: SocialPanelProps) {
  const { raiders, profile } = social;

  return (
    <m.aside
      {...popUp}
      aria-label={profile?.isPlayer ? "Your profile" : profile ? `${profile.name} profile` : raiders?.title}
      onKeyDown={(event) => {
        if (event.key === "Escape") session.closeSocial();
      }}
      className="absolute inset-x-2 bottom-2 z-20 flex max-h-[68dvh] flex-col rounded-3xl border border-line bg-panel sm:inset-x-auto sm:top-20 sm:right-5 sm:bottom-24 sm:max-h-none sm:w-92"
    >
      <header className="flex items-center justify-between py-2 pr-2 pl-4">
        {profile?.hasList ? (
          <button
            onClick={() => session.closeRaider()}
            className="h-11 text-sm font-semibold text-muted hover:text-red"
          >
            Back
          </button>
        ) : (
          <h2 className="font-semibold">{profile?.isPlayer ? "Your profile" : profile ? "Raider" : raiders?.title}</h2>
        )}
        <button
          onClick={() => session.closeSocial()}
          aria-label="Close raiders"
          className="grid size-11 place-items-center rounded-full hover:bg-snow"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden className="size-5">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-2">
        {profile ? (
          <RaiderProfile profile={profile} wallet={wallet} session={session} unit={unit} onFund={onFund} />
        ) : (
          raiders && <RaiderList raiders={raiders} session={session} />
        )}
      </div>
    </m.aside>
  );
}
