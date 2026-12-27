import type { CoinCatalog } from "@/application/coins";
import { describeCoin } from "@/application/describe-coin";
import type { CoinIdentity } from "@/application/describe-coin";

const DAY = 86_400;

type MockCoin = Omit<CoinIdentity, "picture">;

const mockCoins: MockCoin[] = [
  { symbol: "GIFT", name: "Stolen Gift", seed: 7, startedSeconds: 14 },
  { symbol: "COCOA", name: "Hot Cocoa", seed: 3, startedSeconds: 62 },
  { symbol: "SNOW", name: "Snowball", seed: 11, startedSeconds: 8 },
  { symbol: "DEER", name: "Red Nose", seed: 5, startedSeconds: 95 },
  { symbol: "CANE", name: "Candy Cane", seed: 13, startedSeconds: 34 },
  { symbol: "BERRY", name: "Mistletoe", seed: 2, startedSeconds: 122 },
  { symbol: "ELF", name: "Overtime Elf", seed: 17, startedSeconds: 21 },
  { symbol: "SLEIGH", name: "Night Sleigh", seed: 23, startedSeconds: 48 },
  { symbol: "JINGLE", name: "Jingle Bell", seed: 29, startedSeconds: 77 },
  { symbol: "GINGER", name: "Gingerbread", seed: 31, startedSeconds: 5 },
  { symbol: "COAL", name: "Coal", seed: 37, startedSeconds: 2 * DAY },
  { symbol: "POLE", name: "North Pole", seed: 41, startedSeconds: 5 * DAY },
];

const pictureOf = (symbol: string) => `/coins/${symbol.toLowerCase()}.webp`;

const coins = mockCoins.map((coin) =>
  describeCoin({ ...coin, picture: pictureOf(coin.symbol) }),
);

export const coinCatalog: CoinCatalog = {
  list: () => coins,
  find: (symbol) =>
    coins.find((coin) => coin.symbol.toLowerCase() === symbol.toLowerCase()),
};
