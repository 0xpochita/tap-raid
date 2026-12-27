import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { RpcBudget } from "./rpc-budget.ts";

const PUBLIC = "https://api.devnet.solana.com";

test("the public RPC gets no more reads of one kind than it allows", () => {
  const budget = new RpcBudget(PUBLIC);
  const allowed = Array.from({ length: 20 }, () => budget.take("getTransaction", 1_000));
  assert.equal(allowed.filter(Boolean).length, 9);
  assert.equal(budget.take("getTransaction", 12_000), true);
  assert.equal(budget.take("getBalance", 1_000), true);
});

test("a private RPC has no budget", () => {
  const budget = new RpcBudget("https://rpc.example.com/?key=1");
  assert.ok(Array.from({ length: 50 }, () => budget.take("getTransaction")).every(Boolean));
  assert.equal(budget.left(), Infinity);
});

test("every request counts, and a refused one is asked again", async () => {
  const answers = [200, 429, 200];
  const calls = mock.method(
    globalThis,
    "fetch",
    async () => new Response("", { status: answers.shift() }),
  );
  const budget = new RpcBudget(PUBLIC);
  const before = budget.left();
  assert.equal((await budget.fetch(PUBLIC)).status, 200);
  assert.equal((await budget.fetch(PUBLIC)).status, 200);
  assert.equal(calls.mock.callCount(), 3);
  assert.equal(budget.left(), before - 3);
  calls.mock.restore();
});
