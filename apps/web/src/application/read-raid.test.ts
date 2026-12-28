import assert from "node:assert/strict";
import { test } from "node:test";
import { miniBoss } from "../domain/curve.ts";
import type { Swap } from "../domain/live-raid.ts";
import { describeCareers } from "./career.ts";
import type { LiveRaidState } from "./live-raid.ts";
import { describeCoin, hasUnreadTrades, readRaid } from "./read-raid.ts";
import { RaidReplay } from "./replay.ts";
import { describeVictory } from "./victory.ts";

const START = 1_000;
const STEPS = 40;
const traders = ["Alice", "Bobby", "Carol"];

const swaps: Swap[] = Array.from({ length: STEPS }, (_, index) => ({
  signature: `s${index}`,
  trader: traders[index % 4 === 3 ? 0 : index % 3],
  isBuy: true,
  spent: 0.007,
  tokens: 1_000,
  raised: (miniBoss.target * (index + 1)) / STEPS,
  at: START + Math.floor(index / 2),
}));

const won: LiveRaidState = {
  pool: "pool-won",
  symbol: "GIFT",
  name: "Stolen Gift",
  picture: "/coins/gift.webp",
  startedAt: START,
  now: START + 500,
  finishedAt: START + 19,
  raised: miniBoss.target,
  target: miniBoss.target,
  isOver: true,
  dollarsPerSol: null,
  normalPool: "normal",
  swaps,
};

const live: LiveRaidState = {
  ...won,
  pool: "pool-live",
  symbol: "SNOW",
  startedAt: START + 100,
  now: START + 112,
  finishedAt: null,
  isOver: false,
  normalPool: null,
  swaps: [{ ...swaps[0], signature: "x", trader: "Bobby", at: START + 103 }],
};

test("a coin is described from its trades", () => {
  const coin = describeCoin(won);
  assert.equal(coin.raiders, 3);
  assert.equal(coin.health, 0);
  assert.equal(coin.row, 16);
  assert.ok(Math.abs(coin.volume - STEPS * 0.007) < 1e-9);
  assert.ok(Math.abs(coin.marketCap - miniBoss.endValue) < 1e-9);
  assert.equal(describeCoin(live).startedSeconds, 12);
});

test("a victory counts every hit", () => {
  const victory = describeVictory(readRaid(won));
  assert.ok(victory);
  assert.equal(victory.hits, STEPS);
  assert.equal(victory.boxes.reduce((total, { hits }) => total + hits, 0), STEPS);
  assert.equal(victory.firstBlood.address, "Alice");
  assert.equal(victory.finalBlow.row, 15);
  assert.equal(describeVictory(readRaid({ ...live, swaps: [] })), null);
});

test("careers add up raids and rank by profit in percent", () => {
  const careers = describeCareers([won, live]);
  assert.equal(careers.reduce((total, { hits }) => total + hits, 0), STEPS + 1);
  const shares = careers.map(({ share }) => share ?? -1);
  assert.deepEqual(shares, shares.toSorted((a, b) => b - a));
  const bobby = careers.find(({ address }) => address === "Bobby");
  assert.equal(bobby?.raids.length, 2);
  assert.equal(bobby?.raids[0].symbol, "SNOW");
  assert.equal(bobby?.bossesDown, 1);
  assert.equal(bobby?.rowHits.reduce((total, count) => total + count, 0), bobby?.hits);
});

test("a replay ends with every trade of the raid", () => {
  const replay = new RaidReplay(won, 0);
  for (let frame = 0; !replay.isOver; frame++) {
    assert.ok(frame < 5_000);
    replay.advance(0.016);
  }
  assert.equal(replay.raid.taps.length, STEPS);
  assert.ok(replay.raid.isDefeated);
});

test("seeking a replay shows only what had happened by then", () => {
  const replay = new RaidReplay(won, 19);
  assert.ok(replay.isOver && replay.raid.isDefeated);
  replay.seek(5);
  assert.equal(replay.raid.taps.length, 11);
  replay.seek(0);
  assert.equal(replay.raid.taps.length, 1);
});

test("a won raid has unread trades until its last one is read", () => {
  assert.equal(hasUnreadTrades(won), false);
  assert.equal(hasUnreadTrades({ ...won, swaps: swaps.slice(0, -2) }), true);
  assert.equal(hasUnreadTrades({ ...won, swaps: [] }), true);
});
