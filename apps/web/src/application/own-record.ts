import type { Coin } from "../domain/coin.ts";
import { ROWS } from "../domain/curve.ts";
import { totalsOf } from "./career.ts";
import { CROWD_SIZE } from "./crowd.ts";
import { PLAYER, playerAvatar } from "./raid-session.ts";
import type { RaidSession } from "./raid-session.ts";
import { describeProfile, ownStyle } from "./social.ts";

export type OwnRaid = {
  playedAt: number;
  symbol: string;
  name: string;
  picture: string;
  hits: number;
  misses: number;
  traps: number;
  rowHits: number[];
  titles: string[];
};

export type OwnRecord = { avatar: number; raids: OwnRaid[] };

export type RecordStore = {
  read(): OwnRecord;
  write(record: OwnRecord): void;
  subscribe(listener: () => void): () => void;
};

export type RaidedCoin = Pick<Coin, "symbol" | "name" | "picture">;

export const KEPT_RAIDS = 100;

export const emptyRecord: OwnRecord = { avatar: 0, raids: [] };

export const addRaid = (record: OwnRecord, raid: OwnRaid): OwnRecord => ({
  ...record,
  raids: [raid, ...record.raids.filter(({ playedAt }) => playedAt !== raid.playedAt)].slice(
    0,
    KEPT_RAIDS,
  ),
});

export function keepOwnRecord(
  session: RaidSession,
  { symbol, name, picture }: RaidedCoin,
  store: RecordStore,
  now: () => number,
) {
  let { avatar } = store.read();
  session.chooseAvatar(avatar);
  let { raid } = session;
  let playedAt = now();
  let settled = 0;

  return session.subscribe(() => {
    const chosen = session.avatarOf(PLAYER) - CROWD_SIZE;
    if (chosen !== avatar) {
      avatar = chosen;
      store.write({ ...store.read(), avatar });
    }
    if (session.raid !== raid) {
      raid = session.raid;
      playedAt = now();
      settled = 0;
    }
    const { hits, misses } = raid.wallets[PLAYER];
    if (hits + misses === settled) return;
    settled = hits + misses;
    const { rowHits, titles } = describeProfile(raid, PLAYER, ROWS);
    const traps = raid.taps.filter(
      (tap) => tap.trader === PLAYER && tap.isTrap && tap.status !== "waiting",
    ).length;
    store.write(
      addRaid(store.read(), {
        playedAt, symbol, name, picture, hits, misses, traps, rowHits, titles,
      }),
    );
  });
}

export function describeRecord({ avatar, raids }: OwnRecord) {
  const totals = totalsOf(raids);
  const traps = raids.reduce((total, raid) => total + raid.traps, 0);
  const style = ownStyle(traps, totals.hits + totals.misses);
  return {
    ...totals,
    avatar: playerAvatar(avatar),
    style: style.name,
    about: style.summary,
    raids,
  };
}
