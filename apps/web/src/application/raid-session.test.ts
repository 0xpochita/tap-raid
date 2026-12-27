import assert from "node:assert/strict";
import { test } from "node:test";
import { createCurve, feeAt, mainCurve, miniBoss } from "../domain/curve.ts";
import { dollarStakes, readStake, solStakes } from "../domain/money.ts";
import { Raid } from "../domain/raid.ts";
import { CROWD_SIZE, Crowd, seededRandom } from "./crowd.ts";
import { COPY_LIMIT, PLAYER, RaidSession } from "./raid-session.ts";

const near = (actual: number, expected: number, tolerance: number) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} vs ${expected}`);

test("row costs match the reference curve", () => {
  const expected = [13, 14, 15, 65, 17, 19, 20, 86, 23, 25, 27, 115, 31, 33, 36, 306];
  mainCurve.rowCosts.forEach((cost, row) => near(cost, expected[row], 0.51));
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
      const minimum = mainCurve.minimumTokens(row - 1, feeAt(steps[index], 60)) / 1e6;
      near(minimum, value, 0.006);
    });
  }
});

test("selling reverses buying across rows", () => {
  near(mainCurve.raisedAfterSelling(500, mainCurve.tokensBetween(40, 500)), 40, 1e-6);
});

test("buying and selling at second zero returns about 64 percent", () => {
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
    assert.equal(raid.raised, mainCurve.target);
    assert.ok(raid.elapsed >= 120 && raid.elapsed <= 240, `${raid.elapsed}s`);
    assert.ok(raid.bestChain >= 3, `chain ${raid.bestChain}`);
  }
});

test("copying repeats the next taps of one raider and then stops", () => {
  const session = new RaidSession(7, 14);
  const copied = 2;
  const ownTaps = () => session.raid.taps.filter((tap) => tap.trader === PLAYER);
  session.deposit(10);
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
  session.deposit(1);
  session.startCopying(2);
  for (let time = 0; time < 4 || session.getSnapshot().social.copying; time += 0.05) {
    assert.ok(time < 60);
    session.advance(0.05);
  }
  assert.ok(session.raid.wallets[PLAYER].cash >= 0);
});

test("the player profile follows their own taps and avatar", () => {
  const session = new RaidSession(7, 14);
  session.deposit(1);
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
  const raid = new Raid([20]);
  raid.tap(0, 0, 1, 5);
  raid.tap(0, 0, 1, 10);
  assert.equal(raid.wallets[0].cash, 5);
  assert.equal(raid.taps.length, 2);
  assert.equal(raid.tap(0, 0, 1, 10), "no-cash");
});

test("taking traps back returns all of their money", () => {
  const raid = new Raid([20, 20]);
  raid.tap(0, 5, 3, 5);
  raid.tap(0, 6, 4, 2);
  raid.tap(1, 5, 3, 5);
  assert.equal(raid.cancelTraps(0), 7);
  assert.equal(raid.wallets[0].cash, 20);
  assert.deepEqual(raid.taps.map(({ trader }) => trader), [1]);
});

test("a missed trap of any size returns its money", () => {
  const raid = new Raid([25]);
  raid.tap(0, 9, 0, 25);
  raid.advance(5.1);
  assert.equal(raid.taps[0].status, "missed");
  assert.equal(raid.wallets[0].cash, 25);
});

test("a tap of any size keeps its minimum and stops at the end of its row", () => {
  for (const size of [...dollarStakes.presets, 7.35, dollarStakes.largest]) {
    const raid = new Raid([5_000]);
    while (!raid.isDefeated) {
      const { row } = raid;
      const cash = raid.wallets[0].cash;
      raid.tap(0, row, raid.column, size);
      const tap = raid.taps.at(-1);
      assert.ok(tap);
      assert.equal(tap.status, "hit");
      assert.ok(tap.spent > 0 && tap.spent <= size);
      assert.ok(tap.tokens >= tap.minimum * tap.spent * (1 - 1e-9));
      near(cash - raid.wallets[0].cash, tap.spent, 1e-6);
    }
    near(raid.raised, mainCurve.target, 1e-6);
  }
});

test("copied taps stay at one dollar whatever size the player picks", () => {
  const session = new RaidSession(7, 14);
  session.deposit(100);
  session.chooseSize(25);
  session.startCopying(2);
  for (let time = 0; time < 60; time += 0.05) session.advance(0.05);
  const own = session.raid.taps.filter((tap) => tap.trader === PLAYER);
  assert.ok(own.length > 0 && own.every(({ amount }) => amount === 1));
});

test("a written amount is read only inside the limits", () => {
  const dollars: [string, number][] = [["1", 1], [" $12.50 ", 12.5], ["7,35", 7.35], ["100", 100]];
  for (const [text, amount] of dollars) assert.equal(readStake(text, dollarStakes), amount);
  for (const text of ["", "0", "0.99", "100.01", "1.234", "-5", "1e2", "ten", "1,000"]) {
    assert.equal(readStake(text, dollarStakes), null, text);
  }
  assert.equal(readStake("0,0025", solStakes), 0.0025);
  for (const text of ["0.0005", "0.06", "0.00123"]) assert.equal(readStake(text, solStakes), null);
});

test("a raid refuses amounts outside the limits and takes no money", () => {
  const raid = new Raid([500]);
  for (const amount of [0, -5, NaN, Infinity, dollarStakes.largest + 1]) {
    assert.equal(raid.tap(0, 0, 0, amount), "bad-amount");
  }
  assert.equal(raid.wallets[0].cash, 500);
  assert.equal(raid.taps.length, 0);
});

test("the mini boss has the shape of the main boss at devnet size", () => {
  const mini = createCurve(miniBoss);
  const scale = miniBoss.target / mainCurve.target;
  mini.rowCosts.forEach((cost, row) => near(cost / scale / mainCurve.rowCosts[row], 1, 1e-9));
  near(mini.valueAt(0), 0.09, 1e-12);
  near(mini.rowTopValue(15), 0.9, 1e-12);
});

test("a mini boss can be beaten with taps of any size", () => {
  for (const size of [...solStakes.presets, solStakes.largest]) {
    const raid = new Raid([5], createCurve(miniBoss));
    while (!raid.isDefeated) assert.equal(raid.tap(0, raid.row, raid.column, size), "strike");
    near(raid.raised, miniBoss.target, 1e-9);
    assert.ok(raid.taps.every(({ tokens, spent, minimum }) => tokens >= minimum * spent * (1 - 1e-9)));
  }
});

test("a restarted raid keeps the player's balance and waiting traps", () => {
  const session = new RaidSession(7, 14);
  session.deposit(10);
  session.tap(15, session.raid.column + 5);
  assert.equal(session.raid.wallets[PLAYER].cash, 9);
  session.restart();
  assert.equal(session.raid.wallets[PLAYER].cash, 10);
});
