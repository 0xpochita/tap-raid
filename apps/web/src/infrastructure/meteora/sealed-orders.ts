import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import {
  ComputeBudgetProgram,
  SendTransactionError,
  Transaction,
} from "@solana/web3.js";
import type { Connection, Keypair, PublicKey } from "@solana/web3.js";
import type { Outcome, SignedOrder, UnsignedOrder } from "../../application/live-raid.ts";

const CONFIRM_ATTEMPTS = 40;
const CONFIRM_PAUSE = 400;
const LARGEST_TIP = 1_000;
const SLIPPAGE_ERRORS = ["0x1772", "ExceededSlippage"];

const pause = (milliseconds: number) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

const isPriceFailure = (details: string) =>
  SLIPPAGE_ERRORS.some((text) => details.includes(text));

export async function confirm(connection: Connection, signature: string): Promise<Outcome> {
  for (let attempt = 0; attempt < CONFIRM_ATTEMPTS; attempt++) {
    const { value } = await connection.getSignatureStatuses([signature]);
    const [status] = value;
    if (status?.err) {
      const hasPriceError = isPriceFailure(JSON.stringify(status.err)) ||
        JSON.stringify(status.err).includes("6002");
      return { status: "refused", reason: hasPriceError ? "price" : "failed" };
    }
    if (status && status.confirmationStatus !== "processed") return { status: "done", signature };
    await pause(CONFIRM_PAUSE);
  }
  return { status: "refused", reason: "failed" };
}

export class SealedOrders {
  #key: Buffer;
  #connection: Connection;

  constructor(connection: Connection, secret: Uint8Array) {
    this.#connection = connection;
    this.#key = createHash("sha256").update("tap-raid-order-seal").update(secret).digest();
  }

  #sealOf = (bytes: Buffer) => createHmac("sha256", this.#key).update(bytes).digest();

  async prepare(
    transaction: Transaction,
    owner: PublicKey,
    cosigners: Keypair[] = [],
  ): Promise<UnsignedOrder> {
    const tip = Math.floor(Math.random() * LARGEST_TIP) + 1;
    transaction.instructions.unshift(
      ComputeBudgetProgram.setComputeUnitPrice({ microLamports: tip }),
    );
    transaction.feePayer = owner;
    transaction.recentBlockhash = (
      await this.#connection.getLatestBlockhash("confirmed")
    ).blockhash;
    if (cosigners.length > 0) transaction.partialSign(...cosigners);
    const bytes = transaction.serialize({ requireAllSignatures: false });
    return {
      status: "ready",
      transaction: bytes.toString("base64"),
      seal: this.#sealOf(bytes).toString("base64"),
    };
  }

  async submit(order: SignedOrder): Promise<Outcome> {
    const bytes = Buffer.from(order.transaction, "base64");
    const seal = Buffer.from(order.seal, "base64");
    const expected = this.#sealOf(bytes);
    if (seal.length !== expected.length || !timingSafeEqual(seal, expected)) {
      return { status: "refused", reason: "failed" };
    }
    const transaction = Transaction.from(bytes);
    const { feePayer } = transaction;
    if (!feePayer) return { status: "refused", reason: "failed" };
    transaction.addSignature(feePayer, Buffer.from(order.signature, "base64"));
    if (!transaction.verifySignatures()) return { status: "refused", reason: "failed" };
    return this.send(transaction);
  }

  async send(transaction: Transaction): Promise<Outcome> {
    let signature: string;
    try {
      signature = await this.#connection.sendRawTransaction(transaction.serialize(), {
        preflightCommitment: "confirmed",
      });
    } catch (error) {
      if (!(error instanceof SendTransactionError)) throw error;
      const details = [error.message, ...(error.logs ?? [])].join(" ");
      return { status: "refused", reason: isPriceFailure(details) ? "price" : "failed" };
    }
    return confirm(this.#connection, signature);
  }
}
