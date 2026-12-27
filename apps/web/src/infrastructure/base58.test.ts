import assert from "node:assert/strict";
import { test } from "node:test";
import { Keypair, PublicKey } from "@solana/web3.js";
import { decodeBase58, encodeBase58 } from "./base58.ts";

test("base58 matches Solana addresses in both directions", () => {
  const addresses = [PublicKey.default, ...Array.from({ length: 20 }, () => Keypair.generate().publicKey)];
  for (const address of addresses) {
    assert.equal(encodeBase58(address.toBytes()), address.toBase58());
    assert.deepEqual(decodeBase58(address.toBase58()), Uint8Array.from(address.toBytes()));
  }
});

test("text with other letters is refused", () => {
  assert.throws(() => decodeBase58("0OIl"));
});
