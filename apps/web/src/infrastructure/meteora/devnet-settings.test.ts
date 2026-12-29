import assert from "node:assert/strict";
import test from "node:test";
import { isDevnetOpen } from "./devnet-settings.ts";

const complete = { DEVNET_RPC_URL: "rpc", DEVNET_WALLET: "wallet", DEVNET_RAID_CONFIG: "config" };

test("devnet opens only when every setting is there", () => {
  assert.equal(isDevnetOpen(complete), true);
  assert.equal(isDevnetOpen({}), false);
  for (const name of Object.keys(complete)) {
    assert.equal(isDevnetOpen({ ...complete, [name]: "" }), false);
  }
});
