import assert from "node:assert/strict";
import { test } from "node:test";
import { getQuoteFromInputAmount } from "@meteora-ag/dynamic-bonding-curve-sdk";
import BN from "bn.js";
import { createCurve, feeAt, mainBoss, miniBoss } from "../../domain/curve.ts";
import { QUOTE_DECIMALS, TOKEN_DECIMALS, raidConfig } from "./raid-config.ts";

const TOKEN_UNIT = 10 ** TOKEN_DECIMALS;

test("both bosses match the curve built by the Meteora SDK", () => {
  for (const boss of [mainBoss, miniBoss]) {
    const config = raidConfig(boss);
    const curve = createCurve(boss);
    const quoteUnit = 10 ** QUOTE_DECIMALS[boss.stakes.unit];
    const target = config.migrationQuoteThreshold.toNumber() / quoteUnit;
    assert.ok(Math.abs(target / curve.target - 1) < 0.0005, `${target} vs ${curve.target}`);
    for (const spent of [boss.target * 0.001, boss.target * 0.1, boss.target * 0.5]) {
      const quote = getQuoteFromInputAmount({
        config: config as never,
        amountIn: new BN(Math.floor(spent * quoteUnit)),
        swapBaseForQuote: false,
      });
      const tokens = Number(quote.outputAmount.toString()) / TOKEN_UNIT;
      const expected = curve.tokensBetween(0, spent * (1 - feeAt(0)));
      assert.ok(Math.abs(tokens / expected - 1) < 0.0005, `${tokens} vs ${expected}`);
    }
  }
});
