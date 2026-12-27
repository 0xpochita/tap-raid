import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanSymbol, findLaunchProblem } from "../domain/launch.ts";
import { launchPreview } from "./launch.ts";

test("tickers are cleaned to capital letters and numbers", () => {
  assert.equal(cleanSymbol("$my coin-2026!"), "MYCOIN20");
});

test("a launch needs a fair name and a free ticker", () => {
  assert.equal(findLaunchProblem({ name: "Snow Fox", symbol: "FOX" }, ["GIFT"]), null);
  assert.match(findLaunchProblem({ name: " x ", symbol: "FOX" }, []) ?? "", /name/);
  assert.match(findLaunchProblem({ name: "Snow Fox", symbol: "F" }, []) ?? "", /ticker/);
  assert.match(findLaunchProblem({ name: "Snow Fox", symbol: "fox" }, []) ?? "", /ticker/);
  assert.match(findLaunchProblem({ name: "Gift", symbol: "GIFT" }, ["GIFT"]) ?? "", /already/);
});

test("a previewed coin starts untouched at the bottom of the curve", () => {
  const coin = launchPreview({ name: " Snow Fox ", symbol: "FOX" }, "/fox.webp");
  assert.equal(coin.name, "Snow Fox");
  assert.equal(coin.health, 1);
  assert.equal(coin.row, 1);
  assert.equal(coin.volume, 0);
  assert.equal(Math.round(coin.marketCap), 300);
});
