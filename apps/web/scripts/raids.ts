import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { NATIVE_MINT } from "@solana/spl-token";
import { ComputeBudgetProgram, Connection, Keypair, LAMPORTS_PER_SOL, PublicKey } from "@solana/web3.js";
import { miniBoss, miniCurve } from "../src/domain/curve.ts";
import { pictureUri, pictures, readPicture } from "../src/domain/pictures.ts";
import { Confirmations } from "../src/infrastructure/meteora/confirmations.ts";
import { networkLabels, readNetwork } from "../src/domain/network.ts";
import type { NetworkName } from "../src/domain/network.ts";
import { readSecret } from "../src/infrastructure/meteora/network-settings.ts";
import {
  buildConfig,
  buildGraduation,
  buildPool,
} from "../src/infrastructure/meteora/launch.ts";
import type { Launch } from "../src/infrastructure/meteora/launch.ts";
import { encodeBase58 } from "../src/infrastructure/base58.ts";
import { exploreOn } from "../src/infrastructure/explorer.ts";
import { assertNetwork } from "../src/infrastructure/meteora/networks.ts";
import { raidConfig } from "../src/infrastructure/meteora/raid-config.ts";

const SETTINGS = new URL("../.env.local", import.meta.url);
const PUBLIC_RPC: Record<NetworkName, string> = {
  devnet: "https://api.devnet.solana.com",
  mainnet: "https://api.mainnet-beta.solana.com",
};
const PRIORITY = 200_000;

const usage = `pnpm <devnet|mainnet> <step> [--send]

  wallet                 create a wallet in apps/web/.env.local
  config --fees-to       create the raid config, paid in SOL. Trading fees go to the
                         address in --fees-to, which mainnet requires
  raid --symbol --name --picture --opening   start a raid, its clock runs at once.
                         --opening also buys its first rows
  graduate --pool        move a won raid to DAMM v2

Every step only simulates unless --send is given. On mainnet --send spends real SOL.`;

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    send: { type: "boolean", default: false },
    symbol: { type: "string", default: "CANE" },
    name: { type: "string", default: "Candy Cane" },
    picture: { type: "string", default: "cane" },
    pool: { type: "string" },
    "fees-to": { type: "string" },
    opening: { type: "boolean", default: false },
  },
});

if (existsSync(SETTINGS)) process.loadEnvFile(SETTINGS);

const settingOf = (network: NetworkName, setting: string) =>
  `${network.toUpperCase()}_${setting}`;

function saveSetting(name: string, value: string) {
  const text = existsSync(SETTINGS) ? readFileSync(SETTINGS, "utf8") : "";
  if (new RegExp(`^${name}=`, "m").test(text)) {
    throw new Error(`${name} is already set in .env.local. Remove it first to replace it`);
  }
  const lineBreak = text === "" || text.endsWith("\n") ? "" : "\n";
  appendFileSync(SETTINGS, `${lineBreak}${name}=${value}\n`, { mode: 0o600 });
}

function needSetting(network: NetworkName, setting: string, step: string) {
  const name = settingOf(network, setting);
  const value = process.env[name];
  if (!value) throw new Error(`${name} is missing. Run "pnpm ${network} ${step}" first`);
  return value;
}

function createWallet(network: NetworkName) {
  const name = settingOf(network, "WALLET");
  if (process.env[name]) throw new Error(`${name} is already in .env.local`);
  const wallet = Keypair.generate();
  saveSetting(name, JSON.stringify([...wallet.secretKey]));
  const rpc = settingOf(network, "RPC_URL");
  if (!process.env[rpc]) saveSetting(rpc, PUBLIC_RPC[network]);
  console.log(`${networkLabels[network]} wallet: ${wallet.publicKey.toBase58()}`);
  console.log(
    network === "mainnet"
      ? "Its key is in apps/web/.env.local. Send it only the few cents the config costs, and never copy it to Vercel."
      : "Its key is in apps/web/.env.local. Fund it with devnet SOL only.",
  );
}

const refuseWhenSet = (name: string) => {
  if (process.env[name]) throw new Error(`${name} is already set in .env.local`);
};

function readFeeWallet(network: NetworkName, payer: PublicKey) {
  const address = values["fees-to"];
  if (address) return new PublicKey(address);
  if (network === "mainnet") throw new Error("Give your own wallet address with --fees-to");
  return payer;
}

async function run(network: NetworkName, step: string) {
  const connection = new Connection(needSetting(network, "RPC_URL", "wallet"), "confirmed");
  await assertNetwork(connection, network);
  const wallet = Keypair.fromSecretKey(readSecret(needSetting(network, "WALLET", "wallet")));
  const payer = wallet.publicKey;
  const balance = (await connection.getBalance(payer)) / LAMPORTS_PER_SOL;
  console.log(`Network: ${network}\nWallet:  ${payer.toBase58()} (${balance} SOL)`);

  const execute = async (action: string, { transaction, signers }: Launch) => {
    const all = [wallet, ...signers];
    transaction.instructions.unshift(
      ComputeBudgetProgram.setComputeUnitPrice({ microLamports: PRIORITY }),
    );
    transaction.feePayer = payer;
    transaction.recentBlockhash = (await connection.getLatestBlockhash("confirmed")).blockhash;
    transaction.sign(...all);
    const { value } = await connection.simulateTransaction(transaction, undefined, [payer]);
    console.log(`Action:  ${action}`);
    if (value.err) {
      console.log(value.logs?.join("\n"));
      throw new Error(`Simulation failed: ${JSON.stringify(value.err)}`);
    }
    const left = value.accounts?.[0]?.lamports ?? 0;
    const cost = (balance - left / LAMPORTS_PER_SOL).toFixed(5);
    console.log(`Simulation: success, ${value.unitsConsumed} compute units, costs ${cost} SOL`);
    if (!values.send) {
      console.log(`Nothing was sent. Add --send to do this for real on ${network}.`);
      return false;
    }
    if (!transaction.signature) throw new Error("The transaction is not signed");
    const signature = encodeBase58(transaction.signature);
    await connection.sendRawTransaction(transaction.serialize());
    const outcome = await new Confirmations(connection).waitFor(signature);
    console.log(exploreOn(network, "tx", signature));
    if (outcome.status !== "done") throw new Error("The transaction did not go through");
    return true;
  };

  if (step === "config") {
    refuseWhenSet(settingOf(network, "RAID_CONFIG"));
    const feeWallet = readFeeWallet(network, payer);
    console.log(`Fees to: ${feeWallet.toBase58()}`);
    const launch = await buildConfig(
      connection,
      { payer, feeWallet },
      NATIVE_MINT,
      raidConfig(miniBoss),
    );
    const isSent = await execute("create a mini boss config paid in SOL", launch);
    if (isSent) saveSetting(settingOf(network, "RAID_CONFIG"), launch.config.toBase58());
    return;
  }

  const config = new PublicKey(needSetting(network, "RAID_CONFIG", "config --send"));
  if (step === "raid") {
    const { name, symbol } = values;
    const picture = readPicture(values.picture);
    if (!picture) throw new Error(`Pick a picture: ${pictures.join(", ")}`);
    const launch = await buildPool(connection, payer, {
      config,
      quoteMint: NATIVE_MINT,
      coin: { name, symbol, uri: pictureUri(picture) },
      openingOn: values.opening ? miniCurve : null,
    });
    const isSent = await execute(`start the $${symbol} raid`, launch);
    if (isSent) console.log(`Play it at /${network}/raids/${launch.pool.toBase58()}`);
    return;
  }

  if (!values.pool) throw new Error("Give the raid with --pool");
  await execute(
    "move the raid to DAMM v2, which locks its liquidity for good",
    await buildGraduation(connection, payer, new PublicKey(values.pool)),
  );
}

const [networkText = "", step] = positionals;
const network = readNetwork(networkText);
try {
  if (network && step === "wallet") createWallet(network);
  else if (network && ["config", "raid", "graduate"].includes(step)) await run(network, step);
  else console.log(usage);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
