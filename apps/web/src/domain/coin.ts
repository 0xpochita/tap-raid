export type Coin = {
  symbol: string;
  name: string;
  picture: string;
  seed: number;
  startedSeconds: number;
  marketCap: number;
  volume: number;
  holders: number;
  change: number;
  health: number;
  row: number;
  fee: number;
  isGraduated: boolean;
};

const NEW_SECONDS = 30;
const RISING_ROW = 8;

export const isNew = (coin: Coin) =>
  !coin.isGraduated && coin.startedSeconds <= NEW_SECONDS;

export const isRising = (coin: Coin) => !coin.isGraduated && coin.row >= RISING_ROW;
