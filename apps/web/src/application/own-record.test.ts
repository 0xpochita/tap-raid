import assert from "node:assert/strict";
import { test } from "node:test";
import { KEPT_RAIDS, addRaid, describeRecord, emptyRecord, keepOwnRecord } from "./own-record.ts";
import type { OwnRecord } from "./own-record.ts";
import { memoryStore } from "./memory-store.ts";
import { RaidSession, playerAvatar } from "./raid-session.ts";

const coin = { symbol: "GIFT", name: "Stolen Gift", picture: "/coins/gift.webp" };

function clock() {
  let time = 0;
  return () => ++time;
}

const strike = (session: RaidSession) => {
  session.strike();
  session.advance(0.1);
};

test("one raid stays one entry while its hits add up", () => {
  const store = memoryStore<OwnRecord>(emptyRecord);
  const session = new RaidSession(7, 14);
  session.deposit(10_000);
  keepOwnRecord(session, coin, store, clock());
  strike(session);
  strike(session);
  const [raid, ...others] = store.read().raids;
  assert.equal(others.length, 0);
  assert.equal(raid.hits, 2);
  assert.equal(raid.rowHits.reduce((total, count) => total + count, 0), 2);
});

test("a restarted raid gets its own entry, newest first", () => {
  const store = memoryStore<OwnRecord>(emptyRecord);
  const session = new RaidSession(7, 14);
  session.deposit(10_000);
  keepOwnRecord(session, coin, store, clock());
  strike(session);
  strike(session);
  session.restart();
  strike(session);
  assert.deepEqual(store.read().raids.map(({ hits }) => hits), [1, 2]);
  assert.equal(describeRecord(store.read()).hits, 3);
});

test("watching a raid without tapping leaves no entry", () => {
  const store = memoryStore<OwnRecord>(emptyRecord);
  const session = new RaidSession(7, 14);
  session.deposit(10_000);
  keepOwnRecord(session, coin, store, clock());
  for (let time = 0; time < 10; time += 0.1) session.advance(0.1);
  assert.equal(store.read().raids.length, 0);
});

test("the chosen avatar follows the player between raids", () => {
  const store = memoryStore<OwnRecord>({ avatar: 3, raids: [] });
  const session = new RaidSession(7, 14);
  session.deposit(10_000);
  keepOwnRecord(session, coin, store, clock());
  assert.equal(session.getSnapshot().avatar, playerAvatar(3));
  session.chooseAvatar(5);
  assert.equal(store.read().avatar, 5);
});

test("an open raid does not undo an avatar chosen elsewhere", () => {
  const store = memoryStore<OwnRecord>(emptyRecord);
  const session = new RaidSession(7, 14);
  session.deposit(10_000);
  keepOwnRecord(session, coin, store, clock());
  store.write({ ...store.read(), avatar: 3 });
  strike(session);
  assert.equal(store.read().avatar, 3);
  assert.equal(store.read().raids.length, 1);
});

test("a new record is described as a new raider", () => {
  const { style, hits, accuracy } = describeRecord(emptyRecord);
  assert.deepEqual({ style, hits, accuracy }, { style: "New raider", hits: 0, accuracy: 0 });
});

test("only the latest raids are kept", () => {
  const raid = { ...coin, hits: 1, misses: 0, traps: 0, rowHits: [], titles: [] };
  let record = emptyRecord;
  for (let playedAt = 0; playedAt <= KEPT_RAIDS; playedAt++) {
    record = addRaid(record, { ...raid, playedAt });
  }
  assert.equal(record.raids.length, KEPT_RAIDS);
  assert.equal(record.raids[0].playedAt, KEPT_RAIDS);
});
