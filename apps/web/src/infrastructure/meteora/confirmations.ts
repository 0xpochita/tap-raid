import type { Connection, SignatureStatus } from "@solana/web3.js";
import type { Outcome } from "../../application/live-raid.ts";
import { isPublicRpc } from "./rpc-budget.ts";

const PUBLIC_PAUSE = 1_250;
const PRIVATE_PAUSE = 400;
const PATIENCE = 40_000;
const SLIPPAGE_ERRORS = ["6002", "0x1772", "ExceededSlippage"];

export const isPriceFailure = (details: string) =>
  SLIPPAGE_ERRORS.some((text) => details.includes(text));

type Waiting = { since: number; resolve: (outcome: Outcome) => void };

type StatusReader = Pick<Connection, "getSignatureStatuses" | "rpcEndpoint">;

const pause = (milliseconds: number) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

function outcomeOf(signature: string, status: SignatureStatus | null): Outcome | null {
  if (status?.err) {
    const isPrice = isPriceFailure(JSON.stringify(status.err));
    return { status: "refused", reason: isPrice ? "price" : "failed" };
  }
  const isFinal = status !== null && status.confirmationStatus !== "processed";
  return isFinal ? { status: "done", signature } : null;
}

export class Confirmations {
  #connection: StatusReader;
  #pause: number;
  #waiting = new Map<string, Waiting>();
  #isAsking = false;

  constructor(connection: StatusReader, wait?: number) {
    this.#connection = connection;
    this.#pause = wait ?? (isPublicRpc(connection.rpcEndpoint) ? PUBLIC_PAUSE : PRIVATE_PAUSE);
  }

  waitFor(signature: string): Promise<Outcome> {
    return new Promise((resolve) => {
      this.#waiting.set(signature, { since: Date.now(), resolve });
      void this.#ask();
    });
  }

  async #ask() {
    if (this.#isAsking) return;
    this.#isAsking = true;
    while (this.#waiting.size > 0) {
      await pause(this.#pause);
      const signatures = [...this.#waiting.keys()];
      const statuses = await this.#read(signatures);
      signatures.forEach((signature, index) => {
        this.#settle(signature, outcomeOf(signature, statuses[index] ?? null));
      });
    }
    this.#isAsking = false;
  }

  async #read(signatures: string[]) {
    try {
      return (await this.#connection.getSignatureStatuses(signatures)).value;
    } catch (error) {
      console.warn("Confirmations are late", error instanceof Error ? error.message : error);
      return [];
    }
  }

  #settle(signature: string, outcome: Outcome | null) {
    const waiting = this.#waiting.get(signature);
    if (!waiting) return;
    const isLate = Date.now() - waiting.since > PATIENCE;
    if (!outcome && !isLate) return;
    this.#waiting.delete(signature);
    waiting.resolve(outcome ?? { status: "refused", reason: "unconfirmed" });
  }
}
