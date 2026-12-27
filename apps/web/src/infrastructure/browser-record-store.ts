import { emptyRecord } from "@/application/own-record";
import type { OwnRaid, OwnRecord, RecordStore } from "@/application/own-record";
import { PLAYER_AVATARS } from "@/application/raid-session";
import { ROWS } from "@/domain/curve";

const KEY = "tap-raid-record";

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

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

function parse(text: string | null): OwnRecord {
  if (text === null) return emptyRecord;
  try {
    const saved: unknown = JSON.parse(text);
    if (!isObject(saved) || !Array.isArray(saved.raids)) return emptyRecord;
    const avatar = Number(saved.avatar);
    return {
      avatar: isCount(avatar) && avatar < PLAYER_AVATARS ? avatar : emptyRecord.avatar,
      raids: saved.raids.filter(isRaid),
    };
  } catch (error) {
    console.warn("The saved raid record is unreadable and starts again", error);
    return emptyRecord;
  }
}

const listeners = new Set<() => void>();
let text: string | null = null;
let record = emptyRecord;
let isStorageBlocked = false;

function blockStorage(error: unknown) {
  isStorageBlocked = true;
  console.warn("This browser does not keep the raid record after the tab closes", error);
}

function refresh() {
  if (isStorageBlocked) return;
  try {
    const latest = localStorage.getItem(KEY);
    if (latest === text) return;
    text = latest;
    record = parse(latest);
  } catch (error) {
    blockStorage(error);
  }
}

const tellListeners = () => {
  for (const listener of listeners) listener();
};

export const recordStore: RecordStore = {
  read: () => {
    refresh();
    return record;
  },
  write: (next) => {
    record = next;
    text = JSON.stringify(next);
    try {
      if (!isStorageBlocked) localStorage.setItem(KEY, text);
    } catch (error) {
      blockStorage(error);
    }
    tellListeners();
  },
  subscribe: (listener) => {
    listeners.add(listener);
    window.addEventListener("storage", listener);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", listener);
    };
  },
};
