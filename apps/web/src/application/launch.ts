import type { Coin } from "../domain/coin.ts";
import type { LaunchDraft } from "../domain/launch.ts";
import { describeCoin } from "./describe-coin.ts";

const seedFrom = (text: string) =>
  [...text].reduce((seed, letter) => (seed * 31 + letter.charCodeAt(0)) >>> 0, 17);

export const launchPreview = (
  { name, symbol }: LaunchDraft,
  picture: string,
): Coin =>
  describeCoin({
    symbol,
    name: name.trim(),
    picture,
    seed: seedFrom(symbol),
    startedSeconds: 0,
  });
