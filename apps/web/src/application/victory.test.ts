import assert from "node:assert/strict";
import { test } from "node:test";
import { ROWS } from "../domain/curve.ts";
import { RaidSession } from "./raid-session.ts";
import { RaidReplay } from "./replay.ts";
import { describeVictory } from "./victory.ts";

const FRAME = 0.0167;
const LONG_ENOUGH = 9999;
const seeds = [37, 41, 7];

test("a replay ends exactly like the raid it repeats", () => {
  for (const seed of seeds) {
    const recorded = new RaidSession(seed, LONG_ENOUGH).raid;
    const replay = new RaidReplay(seed, 0);
    for (let frame = 0; !replay.isOver; frame++) {
      assert.ok(frame * FRAME < 300);
      replay.advance(FRAME);
    }
    assert.deepEqual(replay.session.raid.taps, recorded.taps);
    assert.equal(replay.time, recorded.elapsed);
  }
});

test("seeking to the end shows the beaten boss", () => {
  for (const seed of seeds) {
    const { elapsed } = new RaidSession(seed, LONG_ENOUGH).raid;
    assert.ok(new RaidReplay(seed, elapsed).isOver);
  }
});

test("seeking forward and back lands on the same raid", () => {
  const replay = new RaidReplay(37, 0);
  replay.seek(80);
  const { taps } = replay.session.raid;
  replay.seek(20);
  replay.seek(80);
  assert.deepEqual(replay.session.raid.taps, taps);
});

test("a victory counts every hit and ends in the last row", () => {
  for (const seed of seeds) {
    const { raid } = new RaidSession(seed, LONG_ENOUGH);
    const victory = describeVictory(raid);
    assert.ok(victory);
    const walletHits = raid.wallets.reduce((total, { hits }) => total + hits, 0);
    assert.equal(victory.hits, walletHits);
    assert.equal(victory.boxes.reduce((total, { hits }) => total + hits, 0), walletHits);
    assert.equal(victory.finalBlow.row, ROWS - 1);
    assert.ok(victory.boxes.every(({ hits }) => hits <= victory.busiest.hits));
    assert.ok(victory.boxes.every(({ column }) => column < victory.columns));
  }
});

test("a raid that is still running has no victory", () => {
  assert.equal(describeVictory(new RaidSession(7, 14).raid), null);
});
