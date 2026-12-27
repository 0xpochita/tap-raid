import assert from "node:assert/strict";
import { test } from "node:test";
import { miniBoss, miniCurve } from "../domain/curve.ts";
import { LiveRaidSession } from "./live-raid-session.ts";
import type { LiveRaidGateway, LiveRaidState, Outcome, TapOrder } from "./live-raid.ts";

const START = 1_000;

const state: LiveRaidState = {
  pool: "pool", symbol: "CANE", name: "Candy Cane", picture: "/coins/cane.webp",
  startedAt: START, now: START, finishedAt: null, raised: 0, target: miniBoss.target,
  isOver: false, dollarsPerSol: 60, normalPool: null, swaps: [],
};

async function openSession(states: LiveRaidState[] = [state]) {
  const orders: TapOrder[] = [];
  const sold: string[] = [];
  const unused = () => Promise.reject(new Error("not part of this test"));
  const gateway: LiveRaidGateway = {
    read: () => Promise.resolve(states.at(-1) ?? state),
    balance: () => Promise.resolve(1),
    tap: (_, order) => {
      orders.push(order);
      return new Promise(() => {});
    },
    sell: (pool): Promise<Outcome> => {
      sold.push(pool);
      return Promise.resolve({ status: "done", signature: "sale" });
    },
    holding: unused, graduate: unused, launch: unused, fund: unused,
    explore: () => "",
  };
  const session = new LiveRaidSession(gateway, states[0], "me", 0);
  await session.refreshBalance();
  return { session, orders, sold };
}

test("a second tap on a waiting box cancels it and returns the money", async () => {
  const { session, orders } = await openSession();
  const before = session.getSnapshot().wallet.cash;
  session.tap(0, 3);
  assert.equal(session.getSnapshot().inTraps, 0.001);
  session.tap(0, 3);
  assert.equal(session.getSnapshot().inTraps, 0);
  assert.equal(session.getSnapshot().wallet.cash, before);
  for (let time = 0; time < 20; time += 0.1) session.advance(0.1);
  assert.equal(orders.length, 0);
});

test("a box cannot be cancelled after Santa touched it", async () => {
  const { session, orders } = await openSession();
  session.tap(0, 2);
  for (let time = 0; time < 9.8; time += 0.1) session.advance(0.1);
  session.tap(0, 2);
  for (let time = 0; time < 1; time += 0.1) session.advance(0.1);
  assert.equal(orders.length, 1);
});

test("boxes next to Santa cannot be tapped, but a strike buys there", async () => {
  const { session, orders } = await openSession();
  session.tap(0, 0);
  session.tap(0, 1);
  assert.equal(session.raid.taps.length, 0);
  session.strike();
  session.strike();
  assert.deepEqual(orders.map(({ column, isStrike }) => [column, isStrike]), [[0, true], [0, true]]);
});

test("a box below Santa buys once a sale brings the price down to it", async () => {
  const high = miniCurve.rowEnd(1) + 0.001;
  const low = miniCurve.rowEnd(0) - 0.001;
  const swap = { trader: "other", spent: 0.01, tokens: 1_000 };
  const bought = { ...swap, signature: "a", isBuy: true, raised: high, at: START };
  const sold = { ...swap, signature: "b", isBuy: false, raised: low, at: START + 11 };
  const { session, orders } = await openSession([
    { ...state, raised: high, swaps: [bought] },
    { ...state, now: START + 11, raised: low, swaps: [bought, sold] },
  ]);
  assert.equal(session.raid.row, 2);
  session.tap(0, 2);
  for (let time = 0; time < 11; time += 0.1) session.advance(0.1);
  assert.equal(orders.length, 0);
  await session.refresh();
  session.advance(0.1);
  assert.deepEqual(orders.map(({ row, column }) => [row, column]), [[0, 2]]);
});

const swapAt = (signature: string, trader: string, raised: number, at: number, isBuy = true) => ({
  signature, trader, isBuy, raised, at: START + at, spent: 0.01, tokens: 1_000,
});

test("an auto sell waits for its row, then sells everything once", async () => {
  const mine = swapAt("a", "me", miniCurve.rowEnd(0) - 0.001, 0);
  const push = swapAt("b", "other", miniCurve.rowEnd(3) + 0.001, 5);
  const { session, sold } = await openSession([
    { ...state, raised: mine.raised, swaps: [mine] },
    { ...state, now: START + 5, raised: push.raised, swaps: [mine, push] },
  ]);
  session.aim();
  assert.ok(session.isAiming);
  session.tap(3, 4);
  assert.deepEqual(session.exit, { row: 3, isAbove: true });
  assert.equal(session.isAiming, false);
  assert.equal(session.raid.taps.filter(({ status }) => status === "waiting").length, 0);
  session.advance(0.1);
  assert.equal(sold.length, 0);
  await session.refresh();
  session.advance(0.1);
  await new Promise((resolve) => setImmediate(resolve));
  session.advance(0.1);
  assert.deepEqual(sold, ["pool"]);
  assert.equal(session.exit, null);
});

test("an auto sell needs coins and a row Santa is not in", async () => {
  const { session } = await openSession();
  session.aim();
  assert.equal(session.isAiming, false);
  const owned = await openSession([{ ...state, raised: 0.001, swaps: [swapAt("a", "me", 0.001, 0)] }]);
  owned.session.aim();
  owned.session.tap(0, 5);
  assert.equal(owned.session.exit, null);
  assert.ok(owned.session.isAiming);
});

test("a rival's sale tells how far Santa drops", async () => {
  const bought = swapAt("a", "other", miniCurve.rowEnd(2) + 0.001, 0);
  const dumped = swapAt("b", "other", miniCurve.rowEnd(0) - 0.001, 3, false);
  const { session } = await openSession([
    { ...state, raised: bought.raised, swaps: [bought] },
    { ...state, now: START + 3, raised: dumped.raised, swaps: [bought, dumped] },
  ]);
  assert.equal(session.raid.sales.length, 0);
  await session.refresh();
  assert.deepEqual(session.raid.sales.map(({ rowsDown }) => rowsDown), [3]);
});
