import { encodeBase58 } from "./base58";
import { fromBase64, toBase64 } from "./bytes";

const DATABASE = "tap-raid-devnet";
const STORE = "wallet";
const RECORD = "keys";

const ask = <Value>(request: IDBRequest<Value>) =>
  new Promise<Value>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

async function openStore(mode: IDBTransactionMode) {
  const request = indexedDB.open(DATABASE, 1);
  request.onupgradeneeded = () => request.result.createObjectStore(STORE);
  const database = await ask(request);
  return database.transaction(STORE, mode).objectStore(STORE);
}

async function loadKeys() {
  const saved: CryptoKeyPair | undefined = await ask((await openStore("readonly")).get(RECORD));
  if (saved) return saved;
  const created = await crypto.subtle.generateKey({ name: "Ed25519" }, false, ["sign", "verify"]);
  const store = await openStore("readwrite");
  const winner: CryptoKeyPair | undefined = await ask(store.get(RECORD));
  if (winner) return winner;
  await ask(store.put(created, RECORD));
  return created;
}

let keys: Promise<CryptoKeyPair> | null = null;

function walletKeys() {
  keys ??= loadKeys().catch((error: unknown) => {
    keys = null;
    throw error;
  });
  return keys;
}

export async function walletAddress() {
  const { publicKey } = await walletKeys();
  return encodeBase58(new Uint8Array(await crypto.subtle.exportKey("raw", publicKey)));
}

export async function signMessage(message: string) {
  const { privateKey } = await walletKeys();
  return toBase64(
    new Uint8Array(await crypto.subtle.sign("Ed25519", privateKey, fromBase64(message))),
  );
}
