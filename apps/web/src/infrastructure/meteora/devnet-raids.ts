import { CpAmm, SwapMode as DammSwapMode, getCurrentPoint, getTokenProgram } from "@meteora-ag/cp-amm-sdk";
import { DynamicBondingCurveClient, SwapMode } from "@meteora-ag/dynamic-bonding-curve-sdk";
import type { PoolConfig } from "@meteora-ag/dynamic-bonding-curve-sdk";
import { AccountLayout, NATIVE_MINT, getAssociatedTokenAddressSync } from "@solana/spl-token";
import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
} from "@solana/web3.js";
import BN from "bn.js";
import type {
  LiveRaidState,
  LaunchOrder,
  Outcome,
  Refusal,
  SignedOrder,
  TapOrder,
  UnsignedOrder,
} from "../../application/live-raid.ts";
import { columnAt, createCurve, miniBoss } from "../../domain/curve.ts";
import { planTap } from "../../domain/live-tap.ts";
import { picturePath, pictureUri, readPicture } from "../../domain/pictures.ts";
import { ChainReader, toUnits } from "./chain-reader.ts";
import type { PoolState } from "./chain-reader.ts";
import { buildGraduation, buildPool } from "./launch.ts";
import { assertNetwork } from "./networks.ts";
import { QUOTE_DECIMALS, TOKEN_DECIMALS } from "./raid-config.ts";
import { SealedOrders, confirm } from "./sealed-orders.ts";

const STATE_LIFE = 900;
const LIST_LIFE = 5_000;
const UNIT = 10 ** TOKEN_DECIMALS;
const SLIPPAGE_BPS = 100;
const SOL_DECIMALS = QUOTE_DECIMALS.SOL;
const DEFAULT_PICTURE = "gift";
const LISTED_RAIDS = 24;
const LAUNCH_COST_SOL = 0.02;
const FEE_RESERVE_SOL = 0.005;
const GIFT_SOL = 0.05;
const ENOUGH_SOL = 0.02;
const SERVER_RESERVE_SOL = 0.1;
const GIFTS_PER_WINDOW = 20;
const GIFT_WINDOW = 600_000;

const refuse = (reason: Refusal) => ({ status: "refused" as const, reason });

const toBase = (amount: number, unit = UNIT) => new BN(Math.floor(amount * unit).toString());

export type DevnetSettings = {
  rpc: string;
  wallet: Uint8Array;
  raidConfig: string;
};

type Cached<Value> = { at: number; value: Promise<Value> };

export class DevnetRaids {
  #connection: Connection;
  #reader: ChainReader;
  #client: DynamicBondingCurveClient;
  #orders: SealedOrders;
  #wallet: Keypair;
  #configKey: PublicKey;
  #ready: Promise<{ config: PoolConfig }> | null = null;
  #states = new Map<string, Cached<LiveRaidState>>();
  #list: Cached<LiveRaidState[]> | null = null;
  #finished = new Map<string, LiveRaidState>();
  #graduations = new Map<string, Promise<Outcome>>();
  #gifts: number[] = [];

  constructor({ rpc, wallet, raidConfig }: DevnetSettings) {
    this.#connection = new Connection(rpc, "confirmed");
    this.#reader = new ChainReader(this.#connection);
    this.#client = new DynamicBondingCurveClient(this.#connection, "confirmed");
    this.#wallet = Keypair.fromSecretKey(wallet);
    this.#orders = new SealedOrders(this.#connection, wallet);
    this.#configKey = new PublicKey(raidConfig);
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
    const config = await this.#reader.readConfig(this.#configKey);
    if (!config.quoteMint.equals(NATIVE_MINT)) throw new Error("The raid config is not paid in SOL");
    return { config };
  }

  #curveOf = (config: PoolConfig) =>
    createCurve({ ...miniBoss, target: toUnits(config.migrationQuoteThreshold, LAMPORTS_PER_SOL) });

  async #describe(address: PublicKey, pool: PoolState, config: PoolConfig) {
    const { name, symbol, uri } = await this.#reader.readName(pool.baseMint);
    const target = toUnits(config.migrationQuoteThreshold, LAMPORTS_PER_SOL);
    const raised = Math.min(target, toUnits(pool.quoteReserve, LAMPORTS_PER_SOL));
    const isMigrated = Boolean(pool.isMigrated);
    return {
      pool: address.toBase58(),
      name,
      symbol,
      picture: picturePath(readPicture(uri) ?? DEFAULT_PICTURE),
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
    await this.#prepare();
    const pools = await this.#client.state.getPoolsByConfig(this.#configKey);
    const newest = pools
      .sort(
        (first, second) =>
          Number(second.account.poolState.activationPoint) -
          Number(first.account.poolState.activationPoint),
      )
      .slice(0, LISTED_RAIDS);
    return Promise.all(newest.map(({ publicKey }) => this.read(publicKey)));
  }

  read(pool: PublicKey) {
    const key = pool.toBase58();
    const finished = this.#finished.get(key);
    if (finished) return Promise.resolve(finished);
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
    const state = {
      ...summary,
      now,
      finishedAt: finished > 0 ? finished : null,
      normalPool: pool.isMigrated ? this.#reader.normalPoolOf(pool, config) : null,
      swaps,
    };
    if (state.normalPool) this.#finished.set(state.pool, state);
    return state;
  }

  async balance(owner: PublicKey) {
    await this.#prepare();
    return (await this.#connection.getBalance(owner)) / LAMPORTS_PER_SOL;
  }

  async tap(
    address: PublicKey,
    owner: PublicKey,
    { row, column, amount, isStrike }: TapOrder,
  ): Promise<UnsignedOrder> {
    const { config } = await this.#prepare();
    const raid = await this.#readRaid(address, [owner]);
    if (!raid) return refuse("failed");
    const { pool, now, others } = raid;
    if (pool.isMigrated) return refuse("over");
    const plan = planTap(this.#curveOf(config), {
      row,
      column,
      amount,
      isStrike,
      raised: toUnits(pool.quoteReserve, LAMPORTS_PER_SOL),
      currentColumn: columnAt(now - Number(pool.activationPoint.toString())),
      balance: (others[0]?.lamports ?? 0) / LAMPORTS_PER_SOL - FEE_RESERVE_SOL,
    });
    if (typeof plan === "string") return refuse(plan);

    const swap = {
      swapBaseForQuote: false,
      swapMode: SwapMode.PartialFill,
      amountIn: toBase(plan.offered, LAMPORTS_PER_SOL),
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
    const amountIn = others[0]
      ? new BN(AccountLayout.decode(others[0].data).amount.toString())
      : new BN(0);
    if (amountIn.isZero()) return refuse("nothing");
    if (pool.isMigrated) return this.#sellOnNormalPool(owner, pool, config, amountIn);
    if (pool.quoteReserve.gte(config.migrationQuoteThreshold)) return refuse("over");
    const swap = { swapBaseForQuote: true, swapMode: SwapMode.ExactIn, amountIn } as const;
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
      owner,
      pool: address,
      referralTokenAccount: null,
      minimumAmountOut,
      ...swap,
    });
    return this.#orders.prepare(transaction, owner);
  }

  async #sellOnNormalPool(
    owner: PublicKey,
    pool: PoolState,
    config: PoolConfig,
    amountIn: BN,
  ): Promise<UnsignedOrder> {
    const address = new PublicKey(this.#reader.normalPoolOf(pool, config));
    const market = new CpAmm(this.#connection);
    const poolState = await market.fetchPoolState(address);
    const isCoinA = poolState.tokenAMint.equals(pool.baseMint);
    const swap = { swapMode: DammSwapMode.ExactIn, amountIn } as const;
    const { minimumAmountOut } = market.getQuote2({
      inputTokenMint: pool.baseMint,
      slippage: SLIPPAGE_BPS,
      currentPoint: await getCurrentPoint(this.#connection, poolState.activationType),
      poolState,
      tokenADecimal: isCoinA ? TOKEN_DECIMALS : SOL_DECIMALS,
      tokenBDecimal: isCoinA ? SOL_DECIMALS : TOKEN_DECIMALS,
      hasReferral: false,
      ...swap,
    });
    if (!minimumAmountOut || minimumAmountOut.isZero()) return refuse("price");
    const transaction = await market.swap2({
      payer: owner,
      pool: address,
      inputTokenMint: pool.baseMint,
      outputTokenMint: config.quoteMint,
      tokenAMint: poolState.tokenAMint,
      tokenBMint: poolState.tokenBMint,
      tokenAVault: poolState.tokenAVault,
      tokenBVault: poolState.tokenBVault,
      tokenAProgram: getTokenProgram(poolState.tokenAFlag),
      tokenBProgram: getTokenProgram(poolState.tokenBFlag),
      referralTokenAccount: null,
      minimumAmountOut,
      ...swap,
    });
    return this.#orders.prepare(transaction, owner);
  }

  async holding(address: PublicKey, owner: PublicKey) {
    const raid = await this.#readRaid(address);
    if (!raid) throw new UnknownRaidError();
    const account = await this.#connection.getAccountInfo(
      getAssociatedTokenAddressSync(raid.pool.baseMint, owner),
    );
    return account ? toUnits(AccountLayout.decode(account.data).amount) : 0;
  }

  async launch(owner: PublicKey, { name, symbol, picture }: LaunchOrder) {
    await this.#prepare();
    const balance = await this.balance(owner);
    if (balance < LAUNCH_COST_SOL) return { pool: "", order: refuse("no-cash") };
    const launch = await buildPool(this.#connection, owner, {
      config: this.#configKey,
      quoteMint: NATIVE_MINT,
      coin: { name, symbol, uri: pictureUri(picture) },
    });
    return {
      pool: launch.pool.toBase58(),
      order: await this.#orders.prepare(launch.transaction, owner, launch.signers),
    };
  }

  graduate(address: PublicKey) {
    const key = address.toBase58();
    const running = this.#graduations.get(key);
    if (running) return running;
    const graduation = this.#graduate(address).finally(() => this.#graduations.delete(key));
    this.#graduations.set(key, graduation);
    return graduation;
  }

  async #graduate(address: PublicKey): Promise<Outcome> {
    const raid = await this.#readRaid(address);
    if (!raid) return refuse("failed");
    if (raid.pool.isMigrated) return refuse("nothing");
    if (raid.pool.quoteReserve.lt(raid.config.migrationQuoteThreshold)) return refuse("failed");
    const payer = this.#wallet.publicKey;
    const { transaction, signers } = await buildGraduation(this.#connection, payer, address);
    transaction.feePayer = payer;
    transaction.recentBlockhash = (
      await this.#connection.getLatestBlockhash("confirmed")
    ).blockhash;
    transaction.sign(this.#wallet, ...signers);
    const outcome = await this.#orders.send(transaction);
    this.#forget();
    return outcome;
  }

  #forget() {
    this.#states.clear();
    this.#list = null;
  }

  async submit(order: SignedOrder): Promise<Outcome> {
    await this.#prepare();
    const outcome = await this.#orders.submit(order);
    if (outcome.status === "done") this.#forget();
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
