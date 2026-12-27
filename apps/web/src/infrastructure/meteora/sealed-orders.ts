import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import {
  ComputeBudgetProgram,
  SendTransactionError,
  Transaction,
} from "@solana/web3.js";
import type { Connection, Keypair, PublicKey } from "@solana/web3.js";
import type { Outcome, SignedOrder, UnsignedOrder } from "../../application/live-raid.ts";
import { encodeBase58 } from "../base58.ts";
import { Confirmations, isPriceFailure } from "./confirmations.ts";

const LARGEST_TIP = 100_000;
const BLOCKHASH_LIFE = 15_000;

export class SealedOrders {
  #key: Buffer;
  #confirmations: Confirmations;
  #blockhash = { at: 0, blockhash: "" };
  #connection: Connection;

  constructor(connection: Connection, secret: Uint8Array) {
    this.#confirmations = new Confirmations(connection);
    this.#connection = connection;
    this.#key = createHash("sha256").update("tap-raid-order-seal").update(secret).digest();
  }

  #sealOf = (bytes: Buffer) => createHmac("sha256", this.#key).update(bytes).digest();

  async #freshBlockhash() {
    if (Date.now() - this.#blockhash.at > BLOCKHASH_LIFE) {
      const { blockhash } = await this.#connection.getLatestBlockhash("confirmed");
      this.#blockhash = { at: Date.now(), blockhash };
    }
    return this.#blockhash.blockhash;
  }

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
    transaction.recentBlockhash = await this.#freshBlockhash();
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
    if (!transaction.signature) return { status: "refused", reason: "failed" };
    const signature = encodeBase58(transaction.signature);
    try {
      await this.#connection.sendRawTransaction(transaction.serialize(), {
        preflightCommitment: "confirmed",
      });
    } catch (error) {
      if (!(error instanceof SendTransactionError)) throw error;
      const details = [error.message, ...(error.logs ?? [])].join(" ");
      return { status: "refused", reason: isPriceFailure(details) ? "price" : "failed" };
    }
    return this.#confirmations.waitFor(signature);
  }
}
