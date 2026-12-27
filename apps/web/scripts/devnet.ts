import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { NATIVE_MINT } from "@solana/spl-token";
import { Connection, Keypair, LAMPORTS_PER_SOL, PublicKey } from "@solana/web3.js";
import { miniBoss, miniCurve } from "../src/domain/curve.ts";
import { pictureUri, pictures, readPicture } from "../src/domain/pictures.ts";
import { Confirmations } from "../src/infrastructure/meteora/confirmations.ts";
import { readSecret } from "../src/infrastructure/meteora/devnet-settings.ts";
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
const PUBLIC_RPC = "https://api.devnet.solana.com";

const usage = `pnpm devnet <step> [--send]

  wallet                 create a test wallet in apps/web/.env.local
  config                 create the raid config, paid in SOL
  raid --symbol --name --picture --opening   start a raid, its clock runs at once.
                         --opening also buys its first rows
  graduate --pool        move a won raid to DAMM v2

Every step only simulates unless --send is given.`;

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    send: { type: "boolean", default: false },
    symbol: { type: "string", default: "CANE" },
    name: { type: "string", default: "Candy Cane" },
    picture: { type: "string", default: "cane" },
    pool: { type: "string" },
    opening: { type: "boolean", default: false },
  },
});

if (existsSync(SETTINGS)) process.loadEnvFile(SETTINGS);

function saveSetting(name: string, value: string) {
  const text = existsSync(SETTINGS) ? readFileSync(SETTINGS, "utf8") : "";
  if (new RegExp(`^${name}=`, "m").test(text)) {
    throw new Error(`${name} is already set in .env.local. Remove it first to replace it`);
  }
  const lineBreak = text === "" || text.endsWith("\n") ? "" : "\n";
  appendFileSync(SETTINGS, `${lineBreak}${name}=${value}\n`, { mode: 0o600 });
}

function needSetting(name: string, step: string) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is missing. Run "pnpm devnet ${step}" first`);
  return value;
}

function createWallet() {
  if (process.env.DEVNET_WALLET) throw new Error("A test wallet is already in .env.local");
  const wallet = Keypair.generate();
  saveSetting("DEVNET_WALLET", JSON.stringify([...wallet.secretKey]));
  if (!process.env.DEVNET_RPC_URL) saveSetting("DEVNET_RPC_URL", PUBLIC_RPC);
  console.log(`Test wallet: ${wallet.publicKey.toBase58()}`);
  console.log("Its key is in apps/web/.env.local. Fund it with devnet SOL only.");
}

const refuseWhenSet = (name: string) => {
  if (process.env[name]) throw new Error(`${name} is already set in .env.local`);
};

async function run(step: string) {
  const connection = new Connection(needSetting("DEVNET_RPC_URL", "wallet"), "confirmed");
  await assertNetwork(connection, "devnet");
  const wallet = Keypair.fromSecretKey(readSecret(needSetting("DEVNET_WALLET", "wallet")));
  const payer = wallet.publicKey;
  const balance = (await connection.getBalance(payer)) / LAMPORTS_PER_SOL;
  console.log(`Network: devnet\nWallet:  ${payer.toBase58()} (${balance} SOL)`);

  const execute = async (action: string, { transaction, signers }: Launch) => {
    const all = [wallet, ...signers];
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
      console.log("Nothing was sent. Add --send to do this for real on devnet.");
      return false;
    }
    if (!transaction.signature) throw new Error("The transaction is not signed");
    const signature = encodeBase58(transaction.signature);
    await connection.sendRawTransaction(transaction.serialize());
    const outcome = await new Confirmations(connection).waitFor(signature);
    console.log(exploreOn("devnet", "tx", signature));
    if (outcome.status !== "done") throw new Error("The transaction did not go through");
    return true;
  };

  if (step === "config") {
    refuseWhenSet("DEVNET_RAID_CONFIG");
    const launch = await buildConfig(connection, payer, NATIVE_MINT, raidConfig(miniBoss));
    const isSent = await execute("create a mini boss config paid in SOL", launch);
    if (isSent) saveSetting("DEVNET_RAID_CONFIG", launch.config.toBase58());
    return;
  }

  const config = new PublicKey(needSetting("DEVNET_RAID_CONFIG", "config --send"));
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
    if (isSent) console.log(`Play it at /raids/${launch.pool.toBase58()}`);
    return;
  }

  if (!values.pool) throw new Error("Give the raid with --pool");
  await execute(
    "move the raid to DAMM v2, which locks its liquidity for good",
    await buildGraduation(connection, payer, new PublicKey(values.pool)),
  );
}

const [step] = positionals;
try {
  if (step === "wallet") createWallet();
  else if (["config", "raid", "graduate"].includes(step)) await run(step);
  else console.log(usage);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
