import {
  DAMM_V2_MIGRATION_FEE_ADDRESS,
  DynamicBondingCurveClient,
  deriveDbcPoolAddress,
} from "@meteora-ag/dynamic-bonding-curve-sdk";
import type { ConfigParameters } from "@meteora-ag/dynamic-bonding-curve-sdk";
import { Keypair, Transaction } from "@solana/web3.js";
import type { Connection, PublicKey } from "@solana/web3.js";

export type Launch = { transaction: Transaction; signers: Keypair[] };

export async function buildConfig(
  connection: Connection,
  payer: PublicKey,
  quoteMint: PublicKey,
  curve: ConfigParameters,
) {
  const client = new DynamicBondingCurveClient(connection, "confirmed");
  const config = Keypair.generate();
  const transaction = await client.partner.createConfig2({
    config: config.publicKey,
    feeClaimer: payer,
    leftoverReceiver: payer,
    payer,
    quoteMint,
    ...curve,
  });
  return { transaction, signers: [config], config: config.publicKey };
}

export async function buildConfigAndPool(
  connection: Connection,
  payer: PublicKey,
  { quoteMint, curve, coin }: { quoteMint: PublicKey; curve: ConfigParameters; coin: Coin },
) {
  const client = new DynamicBondingCurveClient(connection, "confirmed");
  const [config, mint] = [Keypair.generate(), Keypair.generate()];
  const transaction = await client.partner.createConfigAndPool({
    config: config.publicKey,
    feeClaimer: payer,
    leftoverReceiver: payer,
    payer,
    quoteMint,
    ...curve,
    preCreatePoolParam: { ...coin, poolCreator: payer, baseMint: mint.publicKey },
  });
  const pool = deriveDbcPoolAddress(quoteMint, mint.publicKey, config.publicKey);
  return { transaction, signers: [config, mint], mint: mint.publicKey, pool };
}

type Coin = { name: string; symbol: string; uri: string };

export async function buildPool(
  connection: Connection,
  payer: PublicKey,
  { config, quoteMint, coin }: { config: PublicKey; quoteMint: PublicKey; coin: Coin },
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
