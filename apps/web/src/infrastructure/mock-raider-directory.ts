import { describeCareer } from "@/application/career";
import { CROWD_SIZE } from "@/application/crowd";
import { RaidSession } from "@/application/raid-session";
import { coinCatalog } from "./mock-coin-catalog";

const played = coinCatalog.list().map((coin) => ({
  coin,
  raid: new RaidSession(coin.seed, coin.startedSeconds).raid,
}));

const careers = Array.from({ length: CROWD_SIZE }, (_, index) =>
  describeCareer(played, index + 1),
).sort((a, b) => b.accuracy - a.accuracy || b.hits - a.hits);

export const raiderDirectory = {
  list: () => careers,
  find: (slug: string) => careers.find((career) => career.slug === slug),
  rankOf: (slug: string) => careers.findIndex((career) => career.slug === slug) + 1,
};
