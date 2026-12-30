import assert from "node:assert/strict";
import test from "node:test";
import { ComputeBudgetProgram, Keypair, SystemProgram, Transaction } from "@solana/web3.js";
import type { Connection } from "@solana/web3.js";
import { WalletOrders, refusalFor } from "./wallet-orders.ts";

const owner = Keypair.generate();
const blockhash = Keypair.generate().publicKey.toBase58();

const connectionThat = (value: { err: unknown; logs?: string[]; unitsConsumed?: number }) => {
  const connection: Pick<Connection, "getLatestBlockhash" | "simulateTransaction"> = {
    getLatestBlockhash: () => Promise.resolve({ blockhash, lastValidBlockHeight: 1 }),
    simulateTransaction: () =>
      Promise.resolve({ context: { slot: 1 }, value: { logs: null, ...value } as never }),
  };
  return connection as Connection;
};

const payment = () =>
  new Transaction().add(
    ComputeBudgetProgram.setComputeUnitLimit({ units: 600_000 }),
    SystemProgram.transfer({ fromPubkey: owner.publicKey, toPubkey: owner.publicKey, lamports: 1 }),
  );

test("a mainnet order carries one limit and one tip, and no signature of the player", async () => {
  const orders = new WalletOrders(connectionThat({ err: null, unitsConsumed: 1_000 }));
  const order = await orders.prepare(payment(), owner.publicKey);
  assert.equal(order.status, "ready");
  if (order.status !== "ready") return;
  assert.equal(order.seal, null);
  const { instructions, signature } = Transaction.from(Buffer.from(order.transaction, "base64"));
  assert.equal(signature, null);
  const budget = instructions.filter(({ programId }) =>
    programId.equals(ComputeBudgetProgram.programId),
  );
  assert.equal(budget.length, 2);
  assert.equal(budget[0].data.readUInt32LE(1), 1_400);
  assert.equal(instructions.length, 3);
});

test("a mainnet order that would fail is never offered to the wallet", async () => {
  const orders = new WalletOrders(
    connectionThat({ err: { InstructionError: [3, { Custom: 6002 }] }, logs: ["0x1772"] }),
  );
  assert.deepEqual(await orders.prepare(payment(), owner.publicKey), {
    status: "refused",
    reason: "price",
  });
});

test("a failed simulation is explained by its cause", () => {
  assert.equal(refusalFor("Transfer: insufficient lamports 5, need 9"), "no-cash");
  assert.equal(refusalFor('{"InsufficientFundsForRent":{"account_index":0}}'), "no-cash");
  assert.equal(refusalFor("custom program error: 0x1"), "failed");
});
