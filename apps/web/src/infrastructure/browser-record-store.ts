import { emptyRecord } from "@/application/own-record";
import type { OwnRaid } from "@/application/own-record";
import { PLAYER_AVATARS } from "@/application/raid-session";
import { ROWS } from "@/domain/curve";
import { createBrowserStore, isObject } from "./browser-store";

const isCount = (value: unknown) => Number.isInteger(value) && Number(value) >= 0;

const isRaid = (value: unknown): value is OwnRaid =>
  isObject(value) &&
  [value.playedAt, value.hits, value.misses, value.traps].every(isCount) &&
  [value.symbol, value.name].every((text) => typeof text === "string") &&
  typeof value.picture === "string" &&
  value.picture.startsWith("/") &&
  Array.isArray(value.rowHits) &&
  value.rowHits.length === ROWS &&
  value.rowHits.every(isCount) &&
  Array.isArray(value.titles) &&
  value.titles.every((title) => typeof title === "string");

export const recordStore = createBrowserStore("tap-raid-record", emptyRecord, (saved) => {
  if (!isObject(saved) || !Array.isArray(saved.raids)) return emptyRecord;
  const avatar = Number(saved.avatar);
  return {
    avatar: isCount(avatar) && avatar < PLAYER_AVATARS ? avatar : emptyRecord.avatar,
    raids: saved.raids.filter(isRaid),
  };
});
