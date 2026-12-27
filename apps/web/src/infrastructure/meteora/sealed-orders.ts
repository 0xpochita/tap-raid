import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import {
  ComputeBudgetProgram,
  Message,
  SendTransactionError,
  Transaction,
} from "@solana/web3.js";
import type { Connection, PublicKey } from "@solana/web3.js";
import type { Outcome, SignedOrder, UnsignedOrder } from "../../application/live-raid.ts";
import { encodeBase58 } from "../base58.ts";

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

  #sealOf = (message: Buffer) => createHmac("sha256", this.#key).update(message).digest();

  async prepare(transaction: Transaction, owner: PublicKey): Promise<UnsignedOrder> {
    const tip = Math.floor(Math.random() * LARGEST_TIP) + 1;
    transaction.instructions.unshift(
      ComputeBudgetProgram.setComputeUnitPrice({ microLamports: tip }),
    );
    transaction.feePayer = owner;
    transaction.recentBlockhash = (
      await this.#connection.getLatestBlockhash("confirmed")
    ).blockhash;
    const message = transaction.serializeMessage();
    return {
      status: "ready",
      message: message.toString("base64"),
      seal: this.#sealOf(message).toString("base64"),
    };
  }

  async submit(order: SignedOrder): Promise<Outcome> {
    const message = Buffer.from(order.message, "base64");
    const seal = Buffer.from(order.seal, "base64");
    const expected = this.#sealOf(message);
    if (seal.length !== expected.length || !timingSafeEqual(seal, expected)) {
      return { status: "refused", reason: "failed" };
    }
    const signature = encodeBase58(Buffer.from(order.signature, "base64"));
    const transaction = Transaction.populate(Message.from(message), [signature]);
    if (!transaction.verifySignatures()) return { status: "refused", reason: "failed" };
    try {
      await this.#connection.sendRawTransaction(transaction.serialize(), {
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
