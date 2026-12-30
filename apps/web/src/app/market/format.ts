import type { NetworkName } from "@/domain/network";

const MINUTE = 60;
const HOUR = 3600;
const DAY = 86_400;

export const formatChange = (change: number) =>
  `${change >= 0 ? "+" : ""}${Math.round(change * 100)}%`;

export function formatAge(seconds: number) {
  if (seconds < MINUTE) return `${seconds}s ago`;
  if (seconds < HOUR) return `${Math.floor(seconds / MINUTE)}m ago`;
  if (seconds < DAY) return `${Math.floor(seconds / HOUR)}h ago`;
  return `${Math.floor(seconds / DAY)}d ago`;
}

export const pathsOn = (network: NetworkName) => ({
  home: `/${network}`,
  launch: `/${network}/launch`,
  profile: `/${network}/profile`,
  raiders: `/${network}/raiders`,
  raid: (pool: string) => `/${network}/raids/${pool}`,
  raider: (address: string) => `/${network}/raiders/${address}`,
});

export const countOf = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`;

export const formatClock = (seconds: number) =>
  `${Math.floor(seconds / MINUTE)}:${String(Math.floor(seconds % MINUTE)).padStart(2, "0")}`;
