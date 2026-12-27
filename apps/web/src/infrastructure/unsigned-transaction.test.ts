import assert from "node:assert/strict";
import { test } from "node:test";
import { Keypair, SystemProgram, Transaction } from "@solana/web3.js";
import { readSignature, wrapMessage } from "./unsigned-transaction.ts";

const owner = Keypair.generate();
const transaction = new Transaction({
  feePayer: owner.publicKey,
  recentBlockhash: Keypair.generate().publicKey.toBase58(),
}).add(
  SystemProgram.transfer({
    fromPubkey: owner.publicKey,
    toPubkey: Keypair.generate().publicKey,
    lamports: 1,
  }),
);
const message = Uint8Array.from(transaction.serializeMessage());

test("a wrapped message is a transaction a wallet can sign", () => {
  const opened = Transaction.from(wrapMessage(message));
  opened.sign(owner);
  const signature = readSignature(Uint8Array.from(opened.serialize()), message);
  assert.deepEqual(signature, Uint8Array.from(opened.signature ?? []));
});

test("a transaction the wallet changed gives no signature", () => {
  const changed = Transaction.from(wrapMessage(message));
  changed.add(SystemProgram.transfer({
    fromPubkey: owner.publicKey, toPubkey: owner.publicKey, lamports: 2,
  }));
  changed.sign(owner);
  assert.equal(readSignature(Uint8Array.from(changed.serialize()), message), null);
});
