import assert from "node:assert/strict";
import { test } from "node:test";
import { describeCareer } from "./career.ts";
import { CROWD_SIZE } from "./crowd.ts";
import { describeCoin } from "./describe-coin.ts";
import { RaidSession } from "./raid-session.ts";
import { raiderSlug } from "./raiders.ts";

const played = [3, 5, 7].map((seed) => {
  const identity = { symbol: `C${seed}`, name: "Coin", picture: "", seed, startedSeconds: 50 };
  return { coin: describeCoin(identity), raid: new RaidSession(seed, 50).raid };
});

test("a career adds up every raid the raider joined", () => {
  const career = describeCareer(played, 6);
  const wallets = played.map(({ raid }) => raid.wallets[6]);
  assert.equal(career.hits, wallets.reduce((total, { hits }) => total + hits, 0));
  assert.equal(career.misses, wallets.reduce((total, { misses }) => total + misses, 0));
  assert.equal(career.rowHits.reduce((total, count) => total + count, 0), career.hits);
  assert.equal(career.raids.reduce((total, raid) => total + raid.hits, 0), career.hits);
});

test("each raid has exactly one First Blood", () => {
  const firsts = Array.from({ length: CROWD_SIZE }, (_, index) =>
    describeCareer(played, index + 1).titles.find(({ name }) => name === "First Blood"),
  );
  assert.equal(firsts.reduce((total, title) => total + (title?.count ?? 0), 0), played.length);
});

test("every raider has their own address", () => {
  const slugs = Array.from({ length: CROWD_SIZE }, (_, index) => raiderSlug(index + 1));
  assert.equal(new Set(slugs).size, CROWD_SIZE);
  assert.ok(slugs.every((slug) => /^[a-z-]+$/.test(slug)));
});
