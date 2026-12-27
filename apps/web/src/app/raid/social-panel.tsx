import { AnimatePresence, motion } from "motion/react";
import { formatAmount, formatMoney } from "@/application/format-money";
import { COPY_LIMIT } from "@/application/raid-session";
import type { RaidControls, RaidSnapshot } from "@/application/raid-session";
import { dollarStakes } from "@/domain/money";
import type { Unit } from "@/domain/money";
import { percent } from "../market/format";
import { popUp } from "../motion";
import { SnowCap } from "../snow/snow-cap";
import { Avatar } from "./avatar";
import { formatTokens } from "./draw-board";
import { palette } from "./palette";

type Social = RaidSnapshot["social"];
type Raiders = NonNullable<Social["raiders"]>;
type Profile = NonNullable<Social["profile"]>;
type Wallet = RaidSnapshot["wallet"];

const outcomes = { hit: "Hit", missed: "Missed, no purchase", waiting: "Waiting" };

function BotTag() {
  return (
    <span className="rounded-full border border-line px-1.5 py-0.5 text-[10px] font-semibold text-muted">
      BOT
    </span>
  );
}

function RaiderList({ raiders, session }: { raiders: Raiders; session: RaidControls }) {
  return (
    <ul className="divide-y divide-line">
      {raiders.people.map(({ trader, avatar, name, isBot, style, hits, accuracy, isFollowing }) => (
        <li key={trader}>
          <button
            onClick={() => session.openRaider(trader)}
            className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-snow"
          >
            <Avatar avatar={avatar} size={40} ring={isFollowing ? palette.red : palette.line} />
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5 text-sm font-semibold">
                <span className="truncate">{name}</span>
                {isBot && <BotTag />}
              </span>
              <span className="block text-xs text-muted">
                {isFollowing ? `Following, ${style}` : style}
              </span>
            </span>
            <span className="text-right text-xs text-muted">
              <span className="block text-sm font-semibold text-ink">{percent(accuracy)}</span>
              {hits} hits
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

type OwnActionsProps = {
  profile: Profile;
  wallet: Wallet;
  session: RaidControls;
  unit: Unit;
  onFund: () => void;
};

function OwnActions({ profile, wallet, session, unit, onFund }: OwnActionsProps) {
  const money = [
    ["Test money", formatAmount(wallet.cash, unit)],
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
        Get more test money
      </button>
      <div>
        <h4 className="mb-1.5 text-xs text-muted">Choose your avatar</h4>
        <ul className="grid grid-cols-8 gap-1">
          {profile.avatarChoices.map((avatar, choice) => (
            <li key={avatar}>
              <button
                onClick={() => session.chooseAvatar(choice)}
                aria-label={`Avatar ${choice + 1}`}
                aria-pressed={avatar === profile.avatar}
                className="grid h-11 w-full place-items-center rounded-xl hover:bg-snow"
              >
                <Avatar
                  avatar={avatar}
                  size={36}
                  ring={avatar === profile.avatar ? palette.red : palette.line}
                />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

type RaiderProfileProps = OwnActionsProps;

function RaiderProfile({ profile, wallet, session, unit, onFund }: RaiderProfileProps) {
  const { trader, isCopying, isFollowing, averagePrice, rowHits, recent, titles } = profile;
  const busiest = Math.max(1, ...rowHits);
  const stats = [
    ["Hits", profile.hits],
    ["Misses", profile.misses],
    ["Hit rate", percent(profile.accuracy)],
    ["Avg per 1M", averagePrice === null ? "-" : formatAmount(averagePrice, unit)],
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
            {profile.isBot && <BotTag />}
          </h3>
          <p className="text-sm text-muted">
            {profile.style}. {profile.about}.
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
        <OwnActions profile={profile} wallet={wallet} session={session} unit={unit} onFund={onFund} />
      ) : (
        <>
          <div className="flex gap-2 pt-1">
            {profile.isBot && <button
              onClick={() => (isCopying ? session.stopCopying() : session.startCopying(trader))}
              className="relative h-12 flex-1 rounded-full bg-red text-sm font-semibold text-panel"
            >
              <SnowCap size="button" />
              {isCopying ? "Stop copying" : `Copy next ${COPY_LIMIT} taps`}
            </button>}
            <button
              onClick={() => session.toggleFollow(trader)}
              aria-pressed={isFollowing}
              className="h-12 rounded-full bg-[url(/candy-stripe.svg)] p-[3px] text-sm font-semibold"
            >
              <span className="flex h-full items-center rounded-full bg-panel px-4 hover:text-red">
                {isFollowing ? "Following" : "Follow"}
              </span>
            </button>
          </div>
          {profile.isBot && <p className="text-xs text-muted">
            Each copy uses {formatMoney(dollarStakes.lot, unit)} of your test money. A miss costs nothing. Past hits do not promise
            future ones.
          </p>}
        </>
      )}

      <dl className="grid grid-cols-4 gap-2 text-center">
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
          {recent.map(({ row, isTrap, status, placedAt }) => (
            <li key={`${placedAt}-${row}`} className="flex justify-between py-1.5">
              <span>
                {isTrap ? "Trap" : "Strike"}, row {row + 1}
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
    <motion.aside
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
    </motion.aside>
  );
}
