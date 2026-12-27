const MINUTE = 60;
const HOUR = 3600;
const DAY = 86_400;

export const formatUsd = (value: number) =>
  `$${Math.round(value).toLocaleString("en-US")}`;

export const formatChange = (change: number) =>
  `${change >= 0 ? "+" : ""}${Math.round(change * 100)}%`;

export function formatAge(seconds: number) {
  if (seconds < MINUTE) return `${seconds}s ago`;
  if (seconds < HOUR) return `${Math.floor(seconds / MINUTE)}m ago`;
  if (seconds < DAY) return `${Math.floor(seconds / HOUR)}h ago`;
  return `${Math.floor(seconds / DAY)}d ago`;
}

export const coinPath = (symbol: string) => `/coins/${symbol.toLowerCase()}`;

export const percent = (share: number) => `${Math.round(share * 100)}%`;

export const countOf = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`;

export const formatClock = (seconds: number) =>
  `${Math.floor(seconds / MINUTE)}:${String(Math.floor(seconds % MINUTE)).padStart(2, "0")}`;
