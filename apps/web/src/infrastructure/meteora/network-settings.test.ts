import assert from "node:assert/strict";
import test from "node:test";
import { homeNetwork, isOpen } from "./network-settings.ts";

const devnet = { DEVNET_RPC_URL: "rpc", DEVNET_WALLET: "wallet", DEVNET_RAID_CONFIG: "config" };
const mainnet = { MAINNET_RPC_URL: "rpc", MAINNET_RAID_CONFIG: "config" };

test("a network opens only when every setting of its own is there", () => {
  assert.equal(isOpen("devnet", devnet), true);
  assert.equal(isOpen("mainnet", mainnet), true);
  assert.equal(isOpen("mainnet", devnet), false);
  assert.equal(isOpen("devnet", mainnet), false);
  for (const name of Object.keys(devnet)) {
    assert.equal(isOpen("devnet", { ...devnet, [name]: "" }), false);
  }
  for (const name of Object.keys(mainnet)) {
    assert.equal(isOpen("mainnet", { ...mainnet, [name]: "" }), false);
  }
});

test("the home page shows mainnet, or the demo while only the demo is open", () => {
  assert.equal(homeNetwork({ ...devnet, ...mainnet }), "mainnet");
  assert.equal(homeNetwork(devnet), "devnet");
  assert.equal(homeNetwork({}), "mainnet");
});
