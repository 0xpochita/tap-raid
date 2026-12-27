import { createDbcProgram, deriveDammV2PoolAddress, DAMM_V2_MIGRATION_FEE_ADDRESS } from "@meteora-ag/dynamic-bonding-curve-sdk";
import type { PoolConfig, VirtualPool } from "@meteora-ag/dynamic-bonding-curve-sdk";
import { LAMPORTS_PER_SOL, PublicKey, SYSVAR_CLOCK_PUBKEY } from "@solana/web3.js";
import type { AccountInfo, Connection } from "@solana/web3.js";
import type { Swap } from "../../domain/live-raid.ts";
import { decodeBase58 } from "../base58.ts";
import { TOKEN_DECIMALS } from "./raid-config.ts";

const METADATA_PROGRAM = new PublicKey("metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s");
const NAME_OFFSET = 65;
const CLOCK_TIME_OFFSET = 32;
const EVENT_TAG_BYTES = 8;
const SIGNATURES_PER_READ = 1_000;
const TRANSACTIONS_PER_BATCH = 20;
const NEWEST_TRANSACTION_VERSION = 1;
const UNIT = 10 ** TOKEN_DECIMALS;

type NumberLike = { toString(): string };
export const toUnits = (amount: NumberLike, unit = UNIT) => Number(amount.toString()) / unit;

type Instruction = { programIdIndex: number; data: string };
type RawTransaction = {
  meta: {
    err: unknown;
    innerInstructions?: { instructions: Instruction[] }[];
    loadedAddresses?: { writable: string[]; readonly: string[] };
  };
  transaction: { message: { accountKeys: string[] } };
};

type SwapEvent = {
  pool: PublicKey;
  tradeDirection: number;
  swapResult: { includedFeeInputAmount: NumberLike; outputAmount: NumberLike };
  quoteReserveAmount: NumberLike;
  currentTimestamp: NumberLike;
};

const metadataAddress = (mint: PublicKey) =>
  PublicKey.findProgramAddressSync(
    [Buffer.from("metadata"), METADATA_PROGRAM.toBuffer(), mint.toBuffer()],
    METADATA_PROGRAM,
  )[0];

function readText(data: Buffer, offset: number) {
  const length = data.readUInt32LE(offset);
  const start = offset + 4;
  const text = data.subarray(start, start + length).toString("utf8").replaceAll("\0", "").trim();
  return { text, end: start + length };
}

export type PoolState = VirtualPool["poolState"];

export class ChainReader {
  readonly connection: Connection;
  readonly program: ReturnType<typeof createDbcProgram>;
  #names = new Map<string, { name: string; symbol: string; uri: string }>();
  #histories = new Map<string, { swaps: Swap[]; last?: string }>();

  constructor(connection: Connection) {
    this.connection = connection;
    this.program = createDbcProgram(connection, "confirmed");
  }

  decodePool(account: AccountInfo<Buffer> | null): PoolState | null {
    if (!account?.owner.equals(this.program.programId)) return null;
    const pool: VirtualPool = this.program.coder.accounts.decode("virtualPool", account.data);
    return pool.poolState;
  }

  async readPool(address: PublicKey, others: PublicKey[] = []) {
    const [account, clock, ...rest] = await this.connection.getMultipleAccountsInfo([
      address,
      SYSVAR_CLOCK_PUBKEY,
      ...others,
    ]);
    if (!clock) throw new Error("The network clock is not readable");
    return {
      pool: this.decodePool(account),
      now: Number(clock.data.readBigInt64LE(CLOCK_TIME_OFFSET)),
      others: rest,
    };
  }

  readConfig(address: PublicKey): Promise<PoolConfig> {
    return this.program.account.poolConfig.fetch(address);
  }

  async readName(mint: PublicKey) {
    const key = mint.toBase58();
    const known = this.#names.get(key);
    if (known) return known;
    const account = await this.connection.getAccountInfo(metadataAddress(mint));
    if (!account) return { name: "Unnamed coin", symbol: "COIN", uri: "" };
    const name = readText(account.data, NAME_OFFSET);
    const symbol = readText(account.data, name.end);
    const { text: uri } = readText(account.data, symbol.end);
    const described = { name: name.text, symbol: symbol.text, uri };
    this.#names.set(key, described);
    return described;
  }

  normalPoolOf(pool: PoolState, config: PoolConfig) {
    return deriveDammV2PoolAddress(
      DAMM_V2_MIGRATION_FEE_ADDRESS[config.migrationFeeOption],
      pool.baseMint,
      config.quoteMint,
    ).toBase58();
  }

  async readSwaps(pool: PublicKey) {
    const key = pool.toBase58();
    const history = this.#histories.get(key) ?? { swaps: [] };
    const found = await this.connection.getSignaturesForAddress(
      pool,
      { until: history.last, limit: SIGNATURES_PER_READ },
      "confirmed",
    );
    if (found.length === 0) return history.swaps;
    const signatures = found
      .filter(({ err }) => err === null)
      .map(({ signature }) => signature)
      .reverse();
    const swaps = [...history.swaps];
    for (let start = 0; start < signatures.length; start += TRANSACTIONS_PER_BATCH) {
      const batch = signatures.slice(start, start + TRANSACTIONS_PER_BATCH);
      const transactions = await this.#readTransactions(batch);
      transactions.forEach((transaction, index) => {
        swaps.push(...this.#swapsIn(transaction, batch[index], key));
      });
    }
    this.#histories.set(key, { swaps, last: found[0].signature });
    return swaps;
  }

  async #readTransactions(signatures: string[]) {
    const response = await fetch(this.connection.rpcEndpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(
        signatures.map((signature, id) => ({
          jsonrpc: "2.0",
          id,
          method: "getTransaction",
          params: [
            signature,
            {
              encoding: "json",
              commitment: "confirmed",
              maxSupportedTransactionVersion: NEWEST_TRANSACTION_VERSION,
            },
          ],
        })),
      ),
    });
    if (!response.ok) throw new Error(`The RPC answered ${response.status}`);
    const answers: { id: number; result?: RawTransaction | null }[] = await response.json();
    return signatures.map((_, id) => {
      const transaction = answers.find((answer) => answer.id === id)?.result;
      if (!transaction) throw new Error("A confirmed transaction is not readable yet");
      return transaction;
    });
  }

  #swapsIn({ meta, transaction }: RawTransaction, signature: string, pool: string): Swap[] {
    const { accountKeys } = transaction.message;
    const { writable = [], readonly = [] } = meta.loadedAddresses ?? {};
    const keys = [...accountKeys, ...writable, ...readonly];
    const program = this.program.programId.toBase58();
    return (meta.innerInstructions ?? [])
      .flatMap(({ instructions }) => instructions)
      .filter(({ programIdIndex }) => keys[programIdIndex] === program)
      .flatMap(({ data }) => {
        const bytes = Buffer.from(decodeBase58(data)).subarray(EVENT_TAG_BYTES);
        const event = this.program.coder.events.decode(bytes.toString("base64"));
        if (event?.name !== "evtSwap2") return [];
        const swap: SwapEvent = event.data;
        if (swap.pool.toBase58() !== pool) return [];
        const isBuy = swap.tradeDirection === 1;
        const { includedFeeInputAmount: paid, outputAmount: received } = swap.swapResult;
        return [
          {
            signature,
            trader: accountKeys[0],
            isBuy,
            spent: toUnits(isBuy ? paid : received, LAMPORTS_PER_SOL),
            tokens: toUnits(isBuy ? received : paid),
            raised: toUnits(swap.quoteReserveAmount, LAMPORTS_PER_SOL),
            at: Number(swap.currentTimestamp.toString()),
          },
        ];
      });
  }
}
