import { isObject } from "./browser-store.ts";

const SOL = "So11111111111111111111111111111111111111112";
const SOURCE = `https://lite-api.jup.ag/price/v3?ids=${SOL}`;
const LIFE = 30_000;
const LONGEST_LIFE = 600_000;
const LONGEST_WAIT = 1_500;

export function readDollars(answer: unknown) {
  const quote = isObject(answer) ? answer[SOL] : null;
  const dollars = isObject(quote) ? quote.usdPrice : null;
  return typeof dollars === "number" && Number.isFinite(dollars) && dollars > 0 ? dollars : null;
}

export class SolPrice {
  #dollars: number | null = null;
  #foundAt = 0;
  #askedAt = 0;
  #asking: Promise<void> | null = null;

  async read() {
    if (Date.now() - this.#askedAt > LIFE) {
      this.#askedAt = Date.now();
      this.#asking = this.#ask();
    }
    if (this.#dollars === null) await this.#asking;
    return Date.now() - this.#foundAt < LONGEST_LIFE ? this.#dollars : null;
  }

  async #ask() {
    try {
      const response = await fetch(SOURCE, { signal: AbortSignal.timeout(LONGEST_WAIT) });
      const dollars = response.ok ? readDollars(await response.json()) : null;
      if (dollars === null) throw new Error(`The price source answered ${response.status}`);
      this.#dollars = dollars;
      this.#foundAt = Date.now();
    } catch (error) {
      console.warn("The SOL price is late", error instanceof Error ? error.message : error);
    }
  }
}
