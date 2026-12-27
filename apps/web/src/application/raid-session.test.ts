import assert from "node:assert/strict";
import { test } from "node:test";
import {
  TARGET_USD,
  feeAt,
  minimumTokens,
  raisedAfterSelling,
  rowCosts,
  tokensBetween,
} from "../domain/curve.ts";
import { Raid } from "../domain/raid.ts";
import { CROWD_SIZE, Crowd, seededRandom } from "./crowd.ts";
import { COPY_LIMIT, PLAYER, RaidSession } from "./raid-session.ts";

const near = (actual: number, expected: number, tolerance: number) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} vs ${expected}`);

test("row costs match the reference curve", () => {
  const expected = [13, 14, 15, 65, 17, 19, 20, 86, 23, 25, 27, 115, 31, 33, 36, 306];
  rowCosts.forEach((cost, row) => near(cost, expected[row], 0.51));
});

test("box minimums match the full raid reference table", () => {
  const steps = [0, 6, 12, 24, 36, 60];
  const reference: [number, number[]][] = [
    [16, [0.26, 0.28, 0.29, 0.31, 0.32, 0.33]],
    [12, [0.47, 0.5, 0.52, 0.55, 0.57, 0.58]],
    [8, [0.84, 0.89, 0.93, 0.98, 1.01, 1.03]],
    [4, [1.49, 1.58, 1.65, 1.74, 1.79, 1.84]],
    [1, [2.29, 2.43, 2.54, 2.69, 2.76, 2.83]],
  ];
  for (const [row, values] of reference) {
    values.forEach((value, index) => {
      const minimum = minimumTokens(row - 1, feeAt(steps[index], 60)) / 1e6;
      near(minimum, value, 0.006);
    });
  }
});

test("selling reverses buying across rows", () => {
  near(raisedAfterSelling(500, tokensBetween(40, 500)), 40, 1e-6);
});

test("buying and selling at second zero returns about 64 cents", () => {
  const raid = new Raid([1]);
  assert.equal(raid.tap(0, 0, 0), "strike");
  near(raid.sell(0), 0.64, 1e-6);
});

test("a missed trap returns the money", () => {
  const raid = new Raid([1]);
  assert.equal(raid.tap(0, 5, 1), "trap");
  assert.equal(raid.wallets[0].cash, 0);
  raid.advance(10);
  assert.equal(raid.taps[0].status, "missed");
  assert.equal(raid.wallets[0].cash, 1);
});

test("a trap fires once the price is in its box", () => {
  const raid = new Raid([1]);
  raid.tap(0, 0, 1);
  raid.advance(4.9);
  assert.equal(raid.taps[0].status, "waiting");
  raid.advance(0.2);
  assert.equal(raid.taps[0].status, "hit");
});

test("simulated quick raids end in two to four minutes", () => {
  for (let seed = 1; seed <= 20; seed++) {
    const raid = new Raid(Array<number>(CROWD_SIZE).fill(60));
    const crowd = new Crowd(seededRandom(seed), 0);
    while (!raid.isDefeated && raid.elapsed < 300) {
      crowd.act(raid, 0.05);
      raid.advance(0.05);
    }
    assert.equal(raid.raised, TARGET_USD);
    assert.ok(raid.elapsed >= 120 && raid.elapsed <= 240, `${raid.elapsed}s`);
    assert.ok(raid.bestChain >= 3, `chain ${raid.bestChain}`);
  }
});

test("copying repeats the next taps of one raider and then stops", () => {
  const session = new RaidSession(7, 14);
  const copied = 2;
  const ownTaps = () => session.raid.taps.filter((tap) => tap.trader === PLAYER);
  session.startCopying(copied);
  for (let time = 0; time < 60; time += 0.05) session.advance(0.05);
  assert.equal(ownTaps().length, COPY_LIMIT);
  assert.equal(session.getSnapshot().social.copying, null);
  for (const { row, column } of ownTaps()) {
    assert.ok(
      session.raid.taps.some(
        (tap) => tap.trader === copied && tap.row === row && tap.column === column,
      ),
    );
  }
});

test("copying stops when the player runs out of money", () => {
  const session = new RaidSession(7, 14);
  session.raid.wallets[PLAYER].cash = 1;
  session.startCopying(2);
  for (let time = 0; time < 4 || session.getSnapshot().social.copying; time += 0.05) {
    assert.ok(time < 60);
    session.advance(0.05);
  }
  assert.ok(session.raid.wallets[PLAYER].cash >= 0);
});

test("the player profile follows their own taps and avatar", () => {
  const session = new RaidSession(7, 14);
  session.openRaider(PLAYER);
  assert.equal(session.getSnapshot().social.profile?.style, "New raider");
  session.strike();
  session.chooseAvatar(3);
  const { profile } = session.getSnapshot().social;
  assert.equal(profile?.name, "You");
  assert.equal(profile.style, "Striker");
  assert.equal(profile.hits, 1);
  assert.equal(profile.avatar, profile.avatarChoices[3]);
});

test("a raider profile adds up to the raid record", () => {
  const session = new RaidSession(7, 40);
  session.openRaider(3);
  const { profile } = session.getSnapshot().social;
  assert.ok(profile);
  const { hits, misses } = session.raid.wallets[3];
  assert.equal(profile.rowHits.reduce((total, count) => total + count, 0), hits);
  near(profile.accuracy, hits / (hits + misses), 1e-9);
});
