import assert from "node:assert/strict";
import test from "node:test";
import { accountOn, loggedOut } from "./account.ts";
import type { Account } from "./account.ts";

const wallet: Account = { kind: "wallet", name: "Phantom", icon: null, address: "a" };
const quick: Account = { ...wallet, kind: "quick", name: "Quick play" };

test("quick play never reaches mainnet", () => {
  const state = { ...loggedOut, account: quick, knowsRisk: true };
  assert.equal(accountOn(state, "devnet"), quick);
  assert.equal(accountOn(state, "mainnet"), null);
});

test("a wallet plays on mainnet only after its owner accepted the risk", () => {
  const state = { ...loggedOut, account: wallet };
  assert.equal(accountOn(state, "devnet"), wallet);
  assert.equal(accountOn(state, "mainnet"), null);
  assert.equal(accountOn({ ...state, knowsRisk: true }, "mainnet"), wallet);
});
