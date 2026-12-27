import { DynamicBondingCurveClient, SwapMode } from "@meteora-ag/dynamic-bonding-curve-sdk";
import type { PoolConfig } from "@meteora-ag/dynamic-bonding-curve-sdk";
import { AccountLayout, getAssociatedTokenAddressSync } from "@solana/spl-token";
import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
} from "@solana/web3.js";
import type { AccountInfo } from "@solana/web3.js";
import BN from "bn.js";
import type {
  Balance,
  LiveRaidState,
  LiveRaidSummary,
  Outcome,
  Refusal,
  SignedOrder,
  TapOrder,
  UnsignedOrder,
} from "../../application/live-raid.ts";
import { columnAt, createCurve, miniBoss } from "../../domain/curve.ts";
import { planTap } from "../../domain/live-tap.ts";
import { ChainReader, toUnits } from "./chain-reader.ts";
import type { PoolState } from "./chain-reader.ts";
import { assertNetwork } from "./networks.ts";
import { TOKEN_DECIMALS } from "./raid-config.ts";
import { SealedOrders, confirm } from "./sealed-orders.ts";

const STATE_LIFE = 900;
const LIST_LIFE = 5_000;
const UNIT = 10 ** TOKEN_DECIMALS;
const SLIPPAGE_BPS = 100;
const GIFT_SOL = 0.05;
const ENOUGH_SOL = 0.02;
const SERVER_RESERVE_SOL = 0.1;
const GIFTS_PER_WINDOW = 20;
const GIFT_WINDOW = 600_000;

const refuse = (reason: Refusal) => ({ status: "refused" as const, reason });

const toBase = (amount: number, unit = UNIT) => new BN(Math.floor(amount * unit).toString());

const balanceIn = (account: AccountInfo<Buffer> | null) =>
  account ? toUnits(AccountLayout.decode(account.data).amount) : 0;

export type DevnetSettings = {
  rpc: string;
  wallet: Uint8Array;
  raidConfig: string;
  playPool: string;
};

type Cached<Value> = { at: number; value: Promise<Value> };

export class DevnetRaids {
  #connection: Connection;
  #reader: ChainReader;
  #client: DynamicBondingCurveClient;
  #orders: SealedOrders;
  #wallet: Keypair;
  #configKey: PublicKey;
  #playPool: PublicKey;
  #ready: Promise<{ config: PoolConfig; play: PoolState; playConfig: PoolConfig }> | null = null;
  #states = new Map<string, Cached<LiveRaidState>>();
  #list: Cached<LiveRaidSummary[]> | null = null;
  #gifts: number[] = [];

  constructor({ rpc, wallet, raidConfig, playPool }: DevnetSettings) {
    this.#connection = new Connection(rpc, "confirmed");
    this.#reader = new ChainReader(this.#connection);
    this.#client = new DynamicBondingCurveClient(this.#connection, "confirmed");
    this.#wallet = Keypair.fromSecretKey(wallet);
    this.#orders = new SealedOrders(this.#connection, wallet);
    this.#configKey = new PublicKey(raidConfig);
    this.#playPool = new PublicKey(playPool);
  }

  #prepare() {
    this.#ready ??= this.#check().catch((error: unknown) => {
      this.#ready = null;
      throw error;
    });
    return this.#ready;
  }

  async #check() {
    await assertNetwork(this.#connection, "devnet");
    const [config, { pool: play }] = await Promise.all([
      this.#reader.readConfig(this.#configKey),
      this.#reader.readPool(this.#playPool),
    ]);
    if (!play?.baseMint.equals(config.quoteMint)) {
      throw new Error("The raid config is not paid in the play token");
    }
    return { config, play, playConfig: await this.#reader.readConfig(play.config) };
  }

  #curveOf = (config: PoolConfig) =>
    createCurve({ ...miniBoss, target: toUnits(config.migrationQuoteThreshold) });

  async #describe(address: PublicKey, pool: PoolState, config: PoolConfig) {
    const { name, symbol } = await this.#reader.readName(pool.baseMint);
    const target = toUnits(config.migrationQuoteThreshold);
    const raised = Math.min(target, toUnits(pool.quoteReserve));
    const isMigrated = Boolean(pool.isMigrated);
    return {
      pool: address.toBase58(),
      name,
      symbol,
      picture: `/coins/${symbol.toLowerCase()}.webp`,
      startedAt: Number(pool.activationPoint.toString()),
      raised: isMigrated ? target : raised,
      target,
      isOver: isMigrated || raised >= target,
    };
  }

  list() {
    if (!this.#list || Date.now() - this.#list.at > LIST_LIFE) {
      this.#list = { at: Date.now(), value: this.#readList() };
      this.#list.value.catch(() => {
        this.#list = null;
      });
    }
    return this.#list.value;
  }

  async #readList() {
    const { config } = await this.#prepare();
    const pools = await this.#client.state.getPoolsByConfig(this.#configKey);
    const raids = await Promise.all(
      pools.map(({ publicKey, account }) =>
        this.#describe(publicKey, account.poolState, config),
      ),
    );
    return raids.sort((first, second) => second.startedAt - first.startedAt);
  }

  read(pool: PublicKey) {
    const key = pool.toBase58();
    const cached = this.#states.get(key);
    if (cached && Date.now() - cached.at < STATE_LIFE) return cached.value;
    const value = this.#readState(pool);
    this.#states.set(key, { at: Date.now(), value });
    value.catch(() => this.#states.delete(key));
    return value;
  }

  async #readRaid(address: PublicKey, others: PublicKey[] = []) {
    const { config } = await this.#prepare();
    const read = await this.#reader.readPool(address, others);
    if (!read.pool?.config.equals(this.#configKey)) return null;
    return { ...read, pool: read.pool, config };
  }

  async #readState(address: PublicKey): Promise<LiveRaidState> {
    const raid = await this.#readRaid(address);
    if (!raid) throw new UnknownRaidError();
    const { pool, config, now } = raid;
    const [summary, swaps] = await Promise.all([
      this.#describe(address, pool, config),
      this.#reader.readSwaps(address),
    ]);
    const finished = Number(pool.finishCurveTimestamp.toString());
    return {
      ...summary,
      now,
      finishedAt: finished > 0 ? finished : null,
      normalPool: pool.isMigrated ? this.#reader.normalPoolOf(pool, config) : null,
      swaps,
    };
  }

  async balance(owner: PublicKey): Promise<Balance> {
    const { config } = await this.#prepare();
    const [wallet, tokens] = await this.#connection.getMultipleAccountsInfo([
      owner,
      getAssociatedTokenAddressSync(config.quoteMint, owner),
    ]);
    return { sol: (wallet?.lamports ?? 0) / LAMPORTS_PER_SOL, raid: balanceIn(tokens) };
  }

  async tap(
    address: PublicKey,
    owner: PublicKey,
    { row, column, amount }: TapOrder,
  ): Promise<UnsignedOrder> {
    const { config } = await this.#prepare();
    const raid = await this.#readRaid(address, [
      getAssociatedTokenAddressSync(config.quoteMint, owner),
    ]);
    if (!raid) return refuse("failed");
    const { pool, now, others } = raid;
    if (pool.isMigrated) return refuse("over");
    const plan = planTap(this.#curveOf(config), {
      row,
      column,
      amount,
      raised: toUnits(pool.quoteReserve),
      currentColumn: columnAt(now - Number(pool.activationPoint.toString())),
      balance: balanceIn(others[0]),
    });
    if (typeof plan === "string") return refuse(plan);

    const swap = {
      swapBaseForQuote: false,
      swapMode: SwapMode.PartialFill,
      amountIn: toBase(plan.offered),
    } as const;
    const minimumAmountOut = toBase(plan.minimumTokens);
    if (swap.amountIn.isZero() || minimumAmountOut.isZero()) return refuse("price");
    const quote = this.#client.pool.swapQuote2({
      virtualPool: { poolState: pool },
      config,
      hasReferral: false,
      eligibleForFirstSwapWithMinFee: false,
      currentPoint: new BN(now),
      ...swap,
    });
    if (quote.outputAmount.lt(minimumAmountOut)) return refuse("price");
    const transaction = await this.#client.pool.swap2({
      owner,
      pool: address,
      referralTokenAccount: null,
      minimumAmountOut,
      ...swap,
    });
    return this.#orders.prepare(transaction, owner);
  }

  async sell(address: PublicKey, owner: PublicKey): Promise<UnsignedOrder> {
    const found = await this.#readRaid(address);
    if (!found) return refuse("failed");
    const raid = await this.#readRaid(address, [
      getAssociatedTokenAddressSync(found.pool.baseMint, owner),
    ]);
    if (!raid) return refuse("failed");
    const { pool, config, now, others } = raid;
    if (pool.isMigrated || pool.quoteReserve.gte(config.migrationQuoteThreshold)) {
      return refuse("over");
    }
    const amountIn = others[0]
      ? new BN(AccountLayout.decode(others[0].data).amount.toString())
      : new BN(0);
    if (amountIn.isZero()) return refuse("nothing");
    return this.#swapAtMarket(address, owner, { pool, config, now, amountIn, isSell: true });
  }

  async quotePlayToken(sol: number) {
    const { quote } = await this.#quotePurchase(sol);
    return toUnits(quote.outputAmount);
  }

  async #quotePurchase(sol: number) {
    const { playConfig } = await this.#prepare();
    const { pool, now } = await this.#reader.readPool(this.#playPool);
    if (!pool) throw new Error("The play token pool is not readable");
    const amountIn = toBase(sol, LAMPORTS_PER_SOL);
    const quote = this.#client.pool.swapQuote2({
      virtualPool: { poolState: pool },
      config: playConfig,
      swapBaseForQuote: false,
      hasReferral: false,
      eligibleForFirstSwapWithMinFee: false,
      currentPoint: new BN(now),
      slippageBps: SLIPPAGE_BPS,
      swapMode: SwapMode.ExactIn,
      amountIn,
    });
    return { quote, pool, now, amountIn, playConfig };
  }

  async buyPlayToken(owner: PublicKey, sol: number): Promise<UnsignedOrder> {
    const lamports = await this.#connection.getBalance(owner);
    if (lamports <= sol * LAMPORTS_PER_SOL) return refuse("no-cash");
    const { pool, now, amountIn, playConfig } = await this.#quotePurchase(sol);
    return this.#swapAtMarket(this.#playPool, owner, {
      pool, config: playConfig, now, amountIn, isSell: false,
    });
  }

  async #swapAtMarket(
    address: PublicKey,
    owner: PublicKey,
    { pool, config, now, amountIn, isSell }: {
      pool: PoolState; config: PoolConfig; now: number; amountIn: BN; isSell: boolean;
    },
  ) {
    const swap = {
      swapBaseForQuote: isSell,
      swapMode: SwapMode.ExactIn,
      amountIn,
    } as const;
    const { minimumAmountOut } = this.#client.pool.swapQuote2({
      virtualPool: { poolState: pool },
      config,
      hasReferral: false,
      eligibleForFirstSwapWithMinFee: false,
      currentPoint: new BN(now),
      slippageBps: SLIPPAGE_BPS,
      ...swap,
    });
    if (!minimumAmountOut || minimumAmountOut.isZero()) return refuse("price");
    const transaction = await this.#client.pool.swap2({
      owner, pool: address, referralTokenAccount: null, minimumAmountOut, ...swap,
    });
    return this.#orders.prepare(transaction, owner);
  }

  async submit(order: SignedOrder): Promise<Outcome> {
    await this.#prepare();
    const outcome = await this.#orders.submit(order);
    if (outcome.status === "done") this.#states.clear();
    return outcome;
  }

  async fund(owner: PublicKey): Promise<Outcome> {
    await this.#prepare();
    const recent = this.#gifts.filter((at) => Date.now() - at < GIFT_WINDOW);
    if (recent.length >= GIFTS_PER_WINDOW) return refuse("busy");
    this.#gifts = [...recent, Date.now()];
    const [player, server] = await this.#connection.getMultipleAccountsInfo([
      owner,
      this.#wallet.publicKey,
    ]);
    if ((player?.lamports ?? 0) >= ENOUGH_SOL * LAMPORTS_PER_SOL) return refuse("nothing");
    if ((server?.lamports ?? 0) < SERVER_RESERVE_SOL * LAMPORTS_PER_SOL) return refuse("busy");
    const transaction = new Transaction().add(
      SystemProgram.transfer({
        fromPubkey: this.#wallet.publicKey,
        toPubkey: owner,
        lamports: GIFT_SOL * LAMPORTS_PER_SOL,
      }),
    );
    const signature = await this.#connection.sendTransaction(transaction, [this.#wallet]);
    return confirm(this.#connection, signature);
  }
}

export class UnknownRaidError extends Error {}
