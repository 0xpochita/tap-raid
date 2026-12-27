import assert from "node:assert/strict";
import { test } from "node:test";
import { Keypair, SystemProgram, Transaction } from "@solana/web3.js";
import { messageOf, readSignature } from "./unsigned-transaction.ts";

const owner = Keypair.generate();
const mint = Keypair.generate();

function prepare() {
  const transaction = new Transaction({
    feePayer: owner.publicKey,
    recentBlockhash: Keypair.generate().publicKey.toBase58(),
  }).add(
    SystemProgram.createAccount({
      fromPubkey: owner.publicKey,
      newAccountPubkey: mint.publicKey,
      lamports: 1,
      space: 0,
      programId: SystemProgram.programId,
    }),
  );
  transaction.partialSign(mint);
  return Uint8Array.from(transaction.serialize({ requireAllSignatures: false }));
}

test("the player's signature is read next to the server's own", () => {
  const original = prepare();
  const opened = Transaction.from(original);
  assert.deepEqual(messageOf(original), Uint8Array.from(opened.serializeMessage()));
  opened.partialSign(owner);
  const signature = readSignature(Uint8Array.from(opened.serialize()), original);
  assert.deepEqual(signature, Uint8Array.from(opened.signature ?? []));
});

test("a transaction the wallet changed gives no signature", () => {
  assert.equal(readSignature(prepare(), prepare()), null);
});
