import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Swap } from "../../domain/live-raid.ts";

const FOLDER = join(tmpdir(), "tap-raid-devnet-trades");

type Saved = { swaps: Swap[]; last?: string };

export class TradeHistory {
  swaps: Swap[] = [];
  last?: string;
  fingerprint: string | null = null;
  readAt = 0;
  #file: string;

  constructor(pool: string, folder = FOLDER) {
    this.#file = join(folder, `${pool}.json`);
    try {
      const saved: Saved = JSON.parse(readFileSync(this.#file, "utf8"));
      this.swaps = saved.swaps;
      this.last = saved.last;
    } catch {
      mkdirSync(folder, { recursive: true });
    }
  }

  has(signature: string) {
    return this.swaps.some((swap) => swap.signature === signature);
  }

  add(found: Swap[]) {
    const fresh = found.filter(({ signature }) => !this.has(signature));
    if (fresh.length === 0) return;
    this.swaps = [...this.swaps, ...fresh].sort((first, second) => first.at - second.at);
    this.save();
  }

  readUpTo(signature: string) {
    this.last = signature;
    this.save();
  }

  save() {
    const draft = `${this.#file}.${process.pid}`;
    try {
      writeFileSync(draft, JSON.stringify({ swaps: this.swaps, last: this.last }));
      renameSync(draft, this.#file);
    } catch (error) {
      console.warn("The trade history stays in memory only", error);
    }
  }
}
