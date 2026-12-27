const ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const BASE = 58n;
const BYTE = 256n;

export function encodeBase58(bytes: Uint8Array) {
  let value = bytes.reduce((total, byte) => total * BYTE + BigInt(byte), 0n);
  let text = "";
  for (; value > 0n; value /= BASE) text = ALPHABET[Number(value % BASE)] + text;
  const zeros = bytes.findIndex((byte) => byte !== 0);
  return ALPHABET[0].repeat(zeros < 0 ? bytes.length : zeros) + text;
}

export function decodeBase58(text: string) {
  let value = 0n;
  for (const letter of text) {
    const digit = ALPHABET.indexOf(letter);
    if (digit < 0) throw new Error("This text is not base58");
    value = value * BASE + BigInt(digit);
  }
  const bytes: number[] = [];
  for (; value > 0n; value /= BYTE) bytes.unshift(Number(value % BYTE));
  const zeros = /^1*/.exec(text)?.[0].length ?? 0;
  return Uint8Array.from([...Array<number>(zeros).fill(0), ...bytes]);
}
