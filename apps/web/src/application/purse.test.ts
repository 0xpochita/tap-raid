import assert from "node:assert/strict";
import { test } from "node:test";
import { memoryStore } from "./memory-store.ts";
import { RaidPurse, startingPurse } from "./purse.ts";
import { RaidSession } from "./raid-session.ts";

const prices = { USDC: 1, SOL: 150 };

function openPurse(purse = startingPurse) {
  const store = memoryStore(purse);
  const session = new RaidSession(7, 14);
  const raidPurse = new RaidPurse(session, store, prices);
  raidPurse.open();
  return { store, session, raidPurse };
}

const near = (actual: number, expected: number) =>
  assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} vs ${expected}`);

test("a strike pays with the chosen currency", () => {
  const { store, session, raidPurse } = openPurse();
  session.strike();
  near(store.read().USDC, 99);
  raidPurse.payWith("SOL");
  near(session.held, 150);
  session.chooseSize(5);
  session.strike();
  near(store.read().USDC, 99);
  near(store.read().SOL, 1 - 5 / 150);
});

test("money in a trap still belongs to the player", () => {
  const { store, session } = openPurse();
  session.tap(15, session.raid.column + 5);
  near(store.read().USDC, 100);
  assert.equal(session.raid.wallets[0].cash, 99);
});

test("switching the currency takes waiting traps back first", () => {
  const { store, session, raidPurse } = openPurse();
  session.tap(15, session.raid.column + 5);
  raidPurse.payWith("SOL");
  assert.equal(session.getSnapshot().inTraps, 0);
  near(store.read().USDC, 100);
  near(store.read().SOL, 1);
  near(session.held, 150);
});

test("selling a coin returns the chosen currency", () => {
  const { store, session } = openPurse();
  session.strike();
  session.sellAll();
  assert.ok(store.read().USDC > 99.5 && store.read().USDC < 100);
  near(store.read().SOL, 1);
});

test("test funds reach an open raid", () => {
  const { session, raidPurse } = openPurse({ ...startingPurse, USDC: 0 });
  assert.equal(session.held, 0);
  raidPurse.addFunds();
  near(session.held, 100);
});

test("two open raids share one purse", () => {
  const { store, session, raidPurse } = openPurse();
  const other = new RaidSession(11, 8);
  new RaidPurse(other, store, prices).open();
  session.strike();
  near(other.held, 99);
  raidPurse.payWith("SOL");
  near(other.held, 150);
  other.strike();
  near(store.read().USDC, 99);
  near(session.held, 149);
});
