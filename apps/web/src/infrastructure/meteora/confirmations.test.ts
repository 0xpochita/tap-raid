import assert from "node:assert/strict";
import { test } from "node:test";
import { Confirmations } from "./confirmations.ts";

const landed = { slot: 1, confirmations: null, err: null, confirmationStatus: "confirmed" as const };

test("many taps share one question to the RPC", async () => {
  const asked: string[][] = [];
  const confirmations = new Confirmations(
    {
      rpcEndpoint: "http://rpc",
      getSignatureStatuses: async (signatures) => {
        asked.push(signatures);
        const value = signatures.map((signature) => {
          if (signature === "slow" && asked.length < 3) return null;
          return signature === "moved" ? { ...landed, err: { InstructionError: [1, { Custom: 6002 }] } } : landed;
        });
        return { context: { slot: 1 }, value };
      },
    },
    5,
  );
  const outcomes = await Promise.all(["fast", "moved", "slow"].map((name) => confirmations.waitFor(name)));
  assert.deepEqual(outcomes, [
    { status: "done", signature: "fast" },
    { status: "refused", reason: "price" },
    { status: "done", signature: "slow" },
  ]);
  assert.deepEqual(asked, [["fast", "moved", "slow"], ["slow"], ["slow"]]);
});
