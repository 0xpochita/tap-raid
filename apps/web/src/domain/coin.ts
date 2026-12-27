export type Coin = {
  pool: string;
  symbol: string;
  name: string;
  picture: string;
  startedSeconds: number;
  marketCap: number;
  dollarsPerSol: number | null;
  volume: number;
  raiders: number;
  change: number;
  health: number;
  row: number;
  fee: number;
  isOver: boolean;
  isGraduated: boolean;
};

const NEW_SECONDS = 600;
const RISING_ROW = 8;

export const isNew = (coin: Coin) => !coin.isOver && coin.startedSeconds <= NEW_SECONDS;

export const isRising = (coin: Coin) => !coin.isOver && coin.row >= RISING_ROW;
