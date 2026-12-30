import { createDbcProgram, deriveDammV2PoolAddress, DAMM_V2_MIGRATION_FEE_ADDRESS } from "@meteora-ag/dynamic-bonding-curve-sdk";
import type { PoolConfig, VirtualPool } from "@meteora-ag/dynamic-bonding-curve-sdk";
import { LAMPORTS_PER_SOL, PublicKey, SYSVAR_CLOCK_PUBKEY } from "@solana/web3.js";
import type { AccountInfo, Connection } from "@solana/web3.js";
import { decodeBase58 } from "../base58.ts";
import { TOKEN_DECIMALS } from "./raid-config.ts";
import type { RpcBudget } from "./rpc-budget.ts";
import { TradeHistory } from "./trade-history.ts";

const METADATA_PROGRAM = new PublicKey("metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s");
const NAME_OFFSET = 65;
const CLOCK_TIME_OFFSET = 32;
const EVENT_TAG_BYTES = 8;
const SIGNATURES_PER_READ = 1_000;
const HISTORY_PAUSE = 1_500;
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

const fingerprintOf = (pool: PoolState) =>
  [pool.quoteReserve, pool.baseReserve, pool.sqrtPrice, pool.protocolQuoteFee, pool.isMigrated].join(":");

export class ChainReader {
  readonly connection: Connection;
  readonly program: ReturnType<typeof createDbcProgram>;
  #budget: RpcBudget;
  #names = new Map<string, { name: string; symbol: string; uri: string }>();
  #histories = new Map<string, TradeHistory>();

  constructor(connection: Connection, budget: RpcBudget) {
    this.#budget = budget;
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

  async readClock() {
    const clock = await this.connection.getAccountInfo(SYSVAR_CLOCK_PUBKEY);
    if (!clock) throw new Error("The network clock is not readable");
    return Number(clock.data.readBigInt64LE(CLOCK_TIME_OFFSET));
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

  async readSwaps(pool: PublicKey, state: PoolState) {
    const history = this.#historyOf(pool.toBase58());
    const fingerprint = fingerprintOf(state);
    const raised = toUnits(state.quoteReserve, LAMPORTS_PER_SOL);
    const isCaughtUp = (history.swaps.at(-1)?.raised ?? 0) === raised;
    const isCurrent = isCaughtUp || history.fingerprint === fingerprint;
    const isTooSoon = Date.now() - history.readAt < HISTORY_PAUSE;
    if (isCurrent || isTooSoon) return { swaps: history.swaps, isComplete: isCurrent };
    history.readAt = Date.now();
    try {
      const isComplete = await this.#extend(pool, history);
      if (isComplete) history.fingerprint = fingerprint;
      return { swaps: history.swaps, isComplete };
    } catch (error) {
      console.warn("The trade history is late", error instanceof Error ? error.message : error);
      return { swaps: history.swaps, isComplete: false };
    }
  }

  async noteTransaction(signature: string) {
    const transaction = await this.#readTransaction(signature);
    if (!transaction) return;
    for (const { pool, ...swap } of this.#swapsIn(transaction, signature)) {
      this.#histories.get(pool)?.add([swap]);
    }
  }

  #historyOf(key: string) {
    const known = this.#histories.get(key);
    if (known) return known;
    const created = new TradeHistory(key);
    this.#histories.set(key, created);
    return created;
  }

  async #extend(pool: PublicKey, history: TradeHistory) {
    if (!this.#budget.take("getSignaturesForAddress")) return false;
    const found = await this.connection.getSignaturesForAddress(
      pool,
      { until: history.last, limit: SIGNATURES_PER_READ },
      "confirmed",
    );
    for (const { signature, err } of found.toReversed()) {
      if (err === null && !history.has(signature)) {
        const transaction = await this.#readTransaction(signature);
        if (!transaction) return false;
        const inside = this.#swapsIn(transaction, signature);
        history.add(
          inside.flatMap(({ pool: owner, ...swap }) => (owner === pool.toBase58() ? [swap] : [])),
        );
      }
      history.readUpTo(signature);
    }
    return true;
  }

  async #readTransaction(signature: string): Promise<RawTransaction | null> {
    if (!this.#budget.take("getTransaction")) return null;
    const response = await this.#budget.fetch(this.connection.rpcEndpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "getTransaction",
        params: [
          signature,
          {
            encoding: "json",
            commitment: "confirmed",
            maxSupportedTransactionVersion: NEWEST_TRANSACTION_VERSION,
          },
        ],
      }),
    });
    if (!response.ok) return null;
    const answer: { result?: RawTransaction | null } = await response.json();
    return answer.result ?? null;
  }

  #swapsIn({ meta, transaction }: RawTransaction, signature: string) {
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
        const isBuy = swap.tradeDirection === 1;
        const { includedFeeInputAmount: paid, outputAmount: received } = swap.swapResult;
        return [
          {
            pool: swap.pool.toBase58(),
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
