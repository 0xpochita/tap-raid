import assert from "node:assert/strict";
import { test } from "node:test";
import { createCurve, feeAt, mainCurve, miniBoss } from "../domain/curve.ts";
import { LOT } from "../domain/play-token.ts";
import { LARGEST_TAP, Raid, readTapAmount, tapSizes } from "../domain/raid.ts";
import { CROWD_SIZE, Crowd, seededRandom } from "./crowd.ts";
import { COPY_LIMIT, PLAYER, RaidSession } from "./raid-session.ts";

const near = (actual: number, expected: number, tolerance: number) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} vs ${expected}`);

test("row costs match the reference curve", () => {
  const expected = [13, 14, 15, 65, 17, 19, 20, 86, 23, 25, 27, 115, 31, 33, 36, 306];
  mainCurve.rowCosts.forEach((cost, row) => near(cost, expected[row] * LOT, 51));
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
      const minimum = (mainCurve.minimumTokens(row - 1, feeAt(steps[index], 60)) * LOT) / 1e6;
      near(minimum, value, 0.006);
    });
  }
});

test("selling reverses buying across rows", () => {
  near(mainCurve.raisedAfterSelling(50_000, mainCurve.tokensBetween(4_000, 50_000)), 4_000, 1e-4);
});

test("buying and selling at second zero returns about 64 percent", () => {
  const raid = new Raid([LOT]);
  assert.equal(raid.tap(0, 0, 0), "strike");
  near(raid.sell(0), 64, 1e-4);
});

test("a missed trap returns the money", () => {
  const raid = new Raid([LOT]);
  assert.equal(raid.tap(0, 5, 1), "trap");
  assert.equal(raid.wallets[0].cash, 0);
  raid.advance(10);
  assert.equal(raid.taps[0].status, "missed");
  assert.equal(raid.wallets[0].cash, LOT);
});

test("a trap fires once the price is in its box", () => {
  const raid = new Raid([LOT]);
  raid.tap(0, 0, 1);
  raid.advance(4.9);
  assert.equal(raid.taps[0].status, "waiting");
  raid.advance(0.2);
  assert.equal(raid.taps[0].status, "hit");
});

test("simulated quick raids end in two to four minutes", () => {
  for (let seed = 1; seed <= 20; seed++) {
    const raid = new Raid(Array<number>(CROWD_SIZE).fill(6_000));
    const crowd = new Crowd(seededRandom(seed), 0);
    while (!raid.isDefeated && raid.elapsed < 300) {
      crowd.act(raid, 0.05);
      raid.advance(0.05);
    }
    assert.equal(raid.raised, mainCurve.target);
    assert.ok(raid.elapsed >= 120 && raid.elapsed <= 240, `${raid.elapsed}s`);
    assert.ok(raid.bestChain >= 3, `chain ${raid.bestChain}`);
  }
});

test("copying repeats the next taps of one raider and then stops", () => {
  const session = new RaidSession(7, 14);
  const copied = 2;
  const ownTaps = () => session.raid.taps.filter((tap) => tap.trader === PLAYER);
  session.deposit(10 * LOT);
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
  session.deposit(LOT);
  session.startCopying(2);
  for (let time = 0; time < 4 || session.getSnapshot().social.copying; time += 0.05) {
    assert.ok(time < 60);
    session.advance(0.05);
  }
  assert.ok(session.raid.wallets[PLAYER].cash >= 0);
});

test("the player profile follows their own taps and avatar", () => {
  const session = new RaidSession(7, 14);
  session.deposit(LOT);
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

test("tapping the same box again adds to it", () => {
  const raid = new Raid([2_000]);
  raid.tap(0, 0, 1, 500);
  raid.tap(0, 0, 1, 1_000);
  assert.equal(raid.wallets[0].cash, 500);
  assert.equal(raid.taps.length, 2);
  assert.equal(raid.tap(0, 0, 1, 1_000), "no-cash");
});

test("taking traps back returns all of their money", () => {
  const raid = new Raid([2_000, 2_000]);
  raid.tap(0, 5, 3, 500);
  raid.tap(0, 6, 4, 200);
  raid.tap(1, 5, 3, 500);
  assert.equal(raid.cancelTraps(0), 700);
  assert.equal(raid.wallets[0].cash, 2_000);
  assert.deepEqual(raid.taps.map(({ trader }) => trader), [1]);
});

test("a missed trap of any size returns its money", () => {
  const raid = new Raid([2_500]);
  raid.tap(0, 9, 0, 2_500);
  raid.advance(5.1);
  assert.equal(raid.taps[0].status, "missed");
  assert.equal(raid.wallets[0].cash, 2_500);
});

test("a tap of any size keeps its minimum and stops at the end of its row", () => {
  for (const size of [...tapSizes, 735, LARGEST_TAP]) {
    const raid = new Raid([500_000]);
    while (!raid.isDefeated) {
      const { row } = raid;
      const cash = raid.wallets[0].cash;
      raid.tap(0, row, raid.column, size);
      const tap = raid.taps.at(-1);
      assert.ok(tap);
      assert.equal(tap.status, "hit");
      assert.ok(tap.spent > 0 && tap.spent <= size);
      assert.ok(tap.tokens >= tap.minimum * tap.spent * (1 - 1e-9));
      near(cash - raid.wallets[0].cash, tap.spent, 1e-4);
    }
    near(raid.raised, mainCurve.target, 1e-4);
  }
});

test("copied taps stay at one lot whatever size the player picks", () => {
  const session = new RaidSession(7, 14);
  session.deposit(10_000);
  session.chooseSize(2_500);
  session.startCopying(2);
  for (let time = 0; time < 60; time += 0.05) session.advance(0.05);
  const own = session.raid.taps.filter((tap) => tap.trader === PLAYER);
  assert.ok(own.length > 0 && own.every(({ amount }) => amount === LOT));
});

test("a written amount is read only inside the limits", () => {
  const accepted: [string, number][] = [["100", 100], [" 1,250 ", 1250], ["2.500", 2500], ["10000", 10_000]];
  for (const [text, amount] of accepted) assert.equal(readTapAmount(text), amount);
  for (const text of ["", "0", "99", "10001", "100.5", "1,00", "-500", "1e3", "ten"]) {
    assert.equal(readTapAmount(text), null, text);
  }
});

test("a raid refuses amounts outside the limits and takes no money", () => {
  const raid = new Raid([500]);
  for (const amount of [0, -5, NaN, Infinity, LARGEST_TAP + 1]) {
    assert.equal(raid.tap(0, 0, 0, amount), "bad-amount");
  }
  assert.equal(raid.wallets[0].cash, 500);
  assert.equal(raid.taps.length, 0);
});

test("the mini boss is the main boss at a tenth of the size", () => {
  const mini = createCurve(miniBoss);
  mini.rowCosts.forEach((cost, row) => near(cost * 10, mainCurve.rowCosts[row], 1e-6));
  near(mini.valueAt(0), 3_000, 1e-6);
  near(mini.rowTopValue(15), 30_000, 1e-6);
  near(mini.tokensBetween(0, 1_000), mainCurve.tokensBetween(0, 10_000), 1e-3);
});

test("a mini boss can be beaten with taps of any size", () => {
  for (const size of tapSizes) {
    const raid = new Raid([50_000], createCurve(miniBoss));
    while (!raid.isDefeated) assert.equal(raid.tap(0, raid.row, raid.column, size), "strike");
    near(raid.raised, miniBoss.target, 1e-4);
    assert.ok(raid.taps.every(({ tokens, spent, minimum }) => tokens >= minimum * spent * (1 - 1e-9)));
  }
});

test("a restarted raid keeps the player's balance and waiting traps", () => {
  const session = new RaidSession(7, 14);
  session.deposit(1_000);
  session.tap(15, session.raid.column + 5);
  assert.equal(session.raid.wallets[PLAYER].cash, 900);
  session.restart();
  assert.equal(session.raid.wallets[PLAYER].cash, 1_000);
});
