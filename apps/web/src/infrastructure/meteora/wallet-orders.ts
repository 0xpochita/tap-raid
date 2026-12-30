import { ComputeBudgetProgram, VersionedTransaction } from "@solana/web3.js";
import type { Connection, Keypair, PublicKey, Transaction } from "@solana/web3.js";
import type { Refusal, UnsignedOrder } from "../../application/live-raid.ts";
import { isPriceFailure } from "./confirmations.ts";

const SPARE_UNITS = 1.4;
const LOWEST_TIP = 200_000;
const TIP_RANGE = 100_000;
const MONEY_ERRORS = ["insufficient lamports", "InsufficientFunds", "AccountNotFound"];

export function refusalFor(details: string): Refusal {
  if (isPriceFailure(details)) return "price";
  return MONEY_ERRORS.some((text) => details.includes(text)) ? "no-cash" : "failed";
}

export class WalletOrders {
  #connection: Connection;

  constructor(connection: Connection) {
    this.#connection = connection;
  }

  async prepare(
    transaction: Transaction,
    owner: PublicKey,
    cosigners: Keypair[] = [],
  ): Promise<UnsignedOrder> {
    transaction.instructions = transaction.instructions.filter(
      ({ programId }) => !programId.equals(ComputeBudgetProgram.programId),
    );
    transaction.feePayer = owner;
    const { blockhash } = await this.#connection.getLatestBlockhash("confirmed");
    transaction.recentBlockhash = blockhash;
    const { value } = await this.#connection.simulateTransaction(
      new VersionedTransaction(transaction.compileMessage()),
      { sigVerify: false, commitment: "confirmed" },
    );
    if (value.err || !value.unitsConsumed) {
      const details = [JSON.stringify(value.err), ...(value.logs ?? [])].join(" ");
      const reason = refusalFor(details);
      if (reason === "failed") console.warn("A simulation failed, so nothing was offered", details);
      return { status: "refused", reason };
    }
    const microLamports = LOWEST_TIP + Math.floor(Math.random() * TIP_RANGE);
    transaction.instructions.unshift(
      ComputeBudgetProgram.setComputeUnitLimit({
        units: Math.ceil(value.unitsConsumed * SPARE_UNITS),
      }),
      ComputeBudgetProgram.setComputeUnitPrice({ microLamports }),
    );
    if (cosigners.length > 0) transaction.partialSign(...cosigners);
    const bytes = transaction.serialize({ requireAllSignatures: false });
    return { status: "ready", transaction: bytes.toString("base64"), seal: null };
  }
}
