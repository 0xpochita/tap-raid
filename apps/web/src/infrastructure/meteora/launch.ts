import {
  DAMM_V2_MIGRATION_FEE_ADDRESS,
  DynamicBondingCurveClient,
  SwapMode,
  createDbcProgram,
  deriveDbcPoolAddress,
  deriveDbcTokenVaultAddress,
} from "@meteora-ag/dynamic-bonding-curve-sdk";
import type { ConfigParameters } from "@meteora-ag/dynamic-bonding-curve-sdk";
import { Keypair, Transaction } from "@solana/web3.js";
import type { Connection, PublicKey } from "@solana/web3.js";
import BN from "bn.js";
import type { Curve } from "../../domain/curve.ts";
import { planOpeningBuy } from "../../domain/launch.ts";
import { buildSwap } from "./dbc-swap.ts";
import { QUOTE_DECIMALS, TOKEN_DECIMALS } from "./raid-config.ts";

const OPENING_SLIPPAGE = 0.01;

export type Launch = { transaction: Transaction; signers: Keypair[] };

export async function buildConfig(
  connection: Connection,
  { payer, feeWallet }: { payer: PublicKey; feeWallet: PublicKey },
  quoteMint: PublicKey,
  curve: ConfigParameters,
) {
  const client = new DynamicBondingCurveClient(connection, "confirmed");
  const config = Keypair.generate();
  const transaction = await client.partner.createConfig2({
    config: config.publicKey,
    feeClaimer: feeWallet,
    leftoverReceiver: feeWallet,
    payer,
    quoteMint,
    ...curve,
  });
  return { transaction, signers: [config], config: config.publicKey };
}

type Coin = { name: string; symbol: string; uri: string };

type NewPool = {
  config: PublicKey;
  quoteMint: PublicKey;
  coin: Coin;
  openingOn: Curve | null;
};

function openingSwap(curve: Curve) {
  const { spent, tokens } = planOpeningBuy(curve);
  const units = (amount: number, decimals: number) =>
    new BN(Math.floor(amount * 10 ** decimals).toString());
  return {
    amountIn: units(spent, QUOTE_DECIMALS[curve.stakes.unit]),
    minimumAmountOut: units(tokens * (1 - OPENING_SLIPPAGE), TOKEN_DECIMALS),
  };
}

export async function buildPool(
  connection: Connection,
  payer: PublicKey,
  { config, quoteMint, coin, openingOn }: NewPool,
) {
  const client = new DynamicBondingCurveClient(connection, "confirmed");
  const mint = Keypair.generate();
  const transaction = await client.creator.createPool({
    ...coin,
    payer,
    poolCreator: payer,
    config,
    baseMint: mint.publicKey,
  });
  const pool = deriveDbcPoolAddress(quoteMint, mint.publicKey, config);
  if (openingOn) {
    const swap = await buildSwap(createDbcProgram(connection, "confirmed"), {
      owner: payer,
      address: pool,
      pool: {
        baseMint: mint.publicKey,
        baseVault: deriveDbcTokenVaultAddress(pool, mint.publicKey),
        quoteVault: deriveDbcTokenVaultAddress(pool, quoteMint),
        config,
      },
      swapBaseForQuote: false,
      swapMode: SwapMode.PartialFill,
      ...openingSwap(openingOn),
    });
    transaction.add(...swap.instructions);
  }
  return { transaction, signers: [mint], mint: mint.publicKey, pool };
}

export async function buildGraduation(connection: Connection, payer: PublicKey, pool: PublicKey) {
  const client = new DynamicBondingCurveClient(connection, "confirmed");
  const virtualPool = await client.state.getPool(pool);
  if (!virtualPool) throw new Error("Pool not found");
  const { poolState } = virtualPool;
  const config = await client.state.getPoolConfig(poolState.config);
  if (!config) throw new Error("Pool config not found");
  if (poolState.isMigrated) throw new Error("This raid has already moved to DAMM v2");
  if (poolState.quoteReserve.lt(config.migrationQuoteThreshold)) {
    throw new Error("Krampus is still standing");
  }
  const migration = await client.migration.migrateToDammV2({
    payer,
    pool,
    dammConfig: DAMM_V2_MIGRATION_FEE_ADDRESS[config.migrationFeeOption],
  });
  return {
    transaction: migration.transaction,
    signers: [migration.firstPositionNftKeypair, migration.secondPositionNftKeypair],
  };
}
