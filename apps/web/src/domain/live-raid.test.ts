import assert from "node:assert/strict";
import { test } from "node:test";
import { createCurve, miniBoss } from "./curve.ts";
import { LiveRaid } from "./live-raid.ts";
import type { Swap } from "./live-raid.ts";
import type { Tap } from "./raid.ts";

const curve = createCurve(miniBoss);
const START = 1_000;

const buy = (signature: string, trader: string, raised: number, at: number): Swap => ({
  signature, trader, isBuy: true, spent: 0.001, tokens: 1_000, raised, at: START + at,
});

test("swaps from the chain fill boxes, wallets and the boss bar", () => {
  const raid = new LiveRaid(curve, "me");
  raid.absorb([buy("a", "me", 0.0025, 2), buy("b", "other", 0.005, 12)], START);
  assert.equal(raid.raised, 0.005);
  assert.deepEqual(raid.traders, ["me", "other"]);
  assert.deepEqual(raid.taps.map(({ trader, row, column }) => [trader, row, column]), [
    [0, 0, 0],
    [1, 0, 2],
  ]);
  assert.equal(raid.wallets[0].hits, 1);
  assert.equal(raid.position, curve.positionAt(0.005));
});

test("a swap that was already read is not counted twice", () => {
  const raid = new LiveRaid(curve, "me");
  raid.absorb([buy("a", "me", 0.0025, 2)], START);
  const fresh = raid.absorb([buy("a", "me", 0.0025, 2), buy("b", "me", 0.005, 3)], START);
  assert.deepEqual(fresh.map(({ signature }) => signature), ["b"]);
  assert.equal(raid.wallets[0].hits, 2);
});

test("a sale from outside the app heals the boss", () => {
  const raid = new LiveRaid(curve, "me");
  raid.absorb([buy("a", "other", 0.0125, 2)], START);
  raid.absorb([{ ...buy("b", "other", 0.0075, 4), isBuy: false, tokens: 400 }], START);
  assert.equal(raid.raised, 0.0075);
  assert.equal(raid.wallets[1].tokens, 600);
  assert.ok(raid.lastSaleAt > -Infinity);
});

test("the shown price glides to a new price instead of jumping", () => {
  const raid = new LiveRaid(curve, "me");
  raid.absorb([], START);
  raid.absorb([buy("a", "me", 0.0025, 1)], START);
  assert.equal(raid.position, 0);
  raid.advance(0.1);
  const goal = curve.positionAt(0.0025);
  assert.ok(raid.position > 0 && raid.position < goal);
  for (let time = 0; time < 5; time += 0.1) raid.advance(0.1);
  assert.equal(raid.position, goal);
});

test("the boss falls when the pool reaches its target", () => {
  const raid = new LiveRaid(curve, "me");
  raid.absorb([buy("a", "me", curve.target, 9)], START);
  assert.ok(raid.isDefeated);
});

const trap = (row: number, column: number): Tap => ({
  trader: 0, row, column, isTrap: true, status: "waiting", amount: 0.001, minimum: 0,
  spent: 0, tokens: 0, placedAt: 0, touchedAt: Infinity, settledAt: Infinity,
});

test("a trap opens as the price touches it, and only in the row of the price", () => {
  const raid = new LiveRaid(curve, "me");
  raid.absorb([], START);
  const [reached, above] = [trap(0, 1), trap(1, 1)];
  raid.taps.push(reached, above);
  raid.advance(4);
  assert.equal(reached.touchedAt, Infinity);
  raid.advance(0.6);
  assert.equal(reached.touchedAt, 4.6);
  raid.advance(1);
  assert.equal(reached.touchedAt, 4.6);
  assert.equal(above.touchedAt, Infinity);
});

test("a hit that already opened does not open again when it is confirmed", () => {
  const raid = new LiveRaid(curve, "me");
  raid.absorb([], START);
  raid.taps.push(trap(0, 0));
  raid.advance(1);
  raid.advance(1);
  raid.absorb([buy("a", "me", 0.0025, 1), buy("b", "other", 0.005, 2)], START);
  const [, own, other] = raid.taps;
  assert.deepEqual([own.touchedAt, own.settledAt], [1, 2]);
  assert.equal(other.touchedAt, 2);
});

test("profit is measured against the average cost of the coins sold", () => {
  const raid = new LiveRaid(curve, "me");
  raid.absorb([buy("a", "me", 0.0025, 1), buy("b", "me", 0.005, 2)], START);
  assert.equal(raid.wallets[0].cost, 0.002);
  const sale = { ...buy("c", "me", 0.004, 3), isBuy: false, spent: 0.0015, tokens: 1_000 };
  raid.absorb([sale], START);
  assert.ok(Math.abs(raid.ownSale.gain - 0.0005) < 1e-12);
  assert.ok(Math.abs(raid.wallets[0].cost - 0.001) < 1e-12);
});
