import { CROWD_SIZE } from "@/application/crowd";
import { RaidSession } from "@/application/raid-session";
import { raiderName, styleOf } from "@/application/raiders";
import { coinCatalog } from "./mock-coin-catalog";

const raids = coinCatalog
  .list()
  .map(({ seed, startedSeconds }) => new RaidSession(seed, startedSeconds).raid);

export const raiderDirectory = Array.from({ length: CROWD_SIZE }, (_, index) => {
  const trader = index + 1;
  const records = raids.map((raid) => raid.wallets[trader]);
  const hits = records.reduce((total, { hits }) => total + hits, 0);
  const misses = records.reduce((total, { misses }) => total + misses, 0);
  return {
    trader,
    avatar: index,
    name: raiderName(trader),
    style: styleOf(trader).name,
    raids: records.filter(({ hits, misses }) => hits + misses > 0).length,
    hits,
    accuracy: hits + misses > 0 ? hits / (hits + misses) : 0,
  };
}).sort((a, b) => b.accuracy - a.accuracy || b.hits - a.hits);
