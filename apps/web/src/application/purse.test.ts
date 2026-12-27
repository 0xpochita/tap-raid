import assert from "node:assert/strict";
import { test } from "node:test";
import { ExchangeError } from "./exchange.ts";
import { memoryStore } from "./memory-store.ts";
import { demoExchange, keepPurse, receiveInto, startingPurse } from "./purse.ts";
import { RaidSession } from "./raid-session.ts";

const rates = { USDC: 100, SOL: 15_000 };

test("buying RAID spends the chosen currency", async () => {
  const store = memoryStore(startingPurse);
  const exchange = demoExchange(store, rates, receiveInto(store));
  assert.equal((await exchange.buy("USDC", 10)).received, 1_000);
  await exchange.buy("SOL", 0.5);
  assert.deepEqual(store.read(), { raid: 8_500, USDC: 90, SOL: 0.5 });
});

test("a purchase that cannot be paid changes nothing", async () => {
  const store = memoryStore(startingPurse);
  const exchange = demoExchange(store, rates, receiveInto(store));
  for (const paid of [101, 0, -5, NaN, Infinity]) {
    await assert.rejects(exchange.buy("USDC", paid), ExchangeError);
  }
  assert.deepEqual(store.read(), startingPurse);
});

test("the purse follows what a raid spends and returns", () => {
  const store = memoryStore({ ...startingPurse, raid: 1_000 });
  const session = new RaidSession(7, 14);
  keepPurse(session, store);
  session.tap(15, session.raid.column + 5);
  assert.equal(store.read().raid, 1_000);
  session.strike();
  assert.equal(Math.round(store.read().raid), 900);
  session.cancelTraps();
  assert.equal(Math.round(store.read().raid), 900);
});

test("RAID bought during a raid reaches both the raid and the purse", async () => {
  const store = memoryStore(startingPurse);
  const session = new RaidSession(7, 14);
  keepPurse(session, store);
  await demoExchange(store, rates, (raid) => session.deposit(raid)).buy("USDC", 5);
  assert.equal(session.raid.wallets[0].cash, 500);
  assert.deepEqual(store.read(), { raid: 500, USDC: 95, SOL: 1 });
});
