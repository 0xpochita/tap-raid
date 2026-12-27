import assert from "node:assert/strict";
import { test } from "node:test";
import { createCurve, miniBoss } from "./curve.ts";
import { LiveRaid } from "./live-raid.ts";
import type { Swap } from "./live-raid.ts";

const curve = createCurve(miniBoss);
const START = 1_000;

const buy = (signature: string, trader: string, raised: number, at: number): Swap => ({
  signature, trader, isBuy: true, spent: 100, tokens: 1_000, raised, at: START + at,
});

test("swaps from the chain fill boxes, wallets and the boss bar", () => {
  const raid = new LiveRaid(curve, "me");
  raid.absorb([buy("a", "me", 100, 2), buy("b", "other", 200, 12)], START);
  assert.equal(raid.raised, 200);
  assert.deepEqual(raid.traders, ["me", "other"]);
  assert.deepEqual(raid.taps.map(({ trader, row, column }) => [trader, row, column]), [
    [0, 0, 0],
    [1, 0, 2],
  ]);
  assert.equal(raid.wallets[0].hits, 1);
  assert.equal(raid.position, curve.positionAt(200));
});

test("a swap that was already read is not counted twice", () => {
  const raid = new LiveRaid(curve, "me");
  raid.absorb([buy("a", "me", 100, 2)], START);
  const fresh = raid.absorb([buy("a", "me", 100, 2), buy("b", "me", 200, 3)], START);
  assert.deepEqual(fresh.map(({ signature }) => signature), ["b"]);
  assert.equal(raid.wallets[0].hits, 2);
});

test("a sale from outside the app heals the boss", () => {
  const raid = new LiveRaid(curve, "me");
  raid.absorb([buy("a", "other", 500, 2)], START);
  raid.absorb([{ ...buy("b", "other", 300, 4), isBuy: false, tokens: 400 }], START);
  assert.equal(raid.raised, 300);
  assert.equal(raid.wallets[1].tokens, 600);
  assert.ok(raid.lastSaleAt > -Infinity);
});

test("the shown price glides to a new price instead of jumping", () => {
  const raid = new LiveRaid(curve, "me");
  raid.absorb([], START);
  raid.absorb([buy("a", "me", 100, 1)], START);
  assert.equal(raid.position, 0);
  raid.advance(0.1);
  const goal = curve.positionAt(100);
  assert.ok(raid.position > 0 && raid.position < goal);
  for (let time = 0; time < 5; time += 0.1) raid.advance(0.1);
  assert.equal(raid.position, goal);
});

test("the boss falls when the pool reaches its target", () => {
  const raid = new LiveRaid(curve, "me");
  raid.absorb([buy("a", "me", curve.target, 9)], START);
  assert.ok(raid.isDefeated);
});
