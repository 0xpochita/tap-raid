const SIGNATURE_BYTES = 64;

const messageStart = (transaction: Uint8Array) => 1 + transaction[0] * SIGNATURE_BYTES;

export const messageOf = (transaction: Uint8Array) =>
  transaction.subarray(messageStart(transaction));

export function readSignature(signed: Uint8Array, original: Uint8Array) {
  const kept = messageOf(signed);
  const message = messageOf(original);
  const isSameMessage =
    signed[0] === original[0] &&
    kept.length === message.length &&
    kept.every((byte, index) => byte === message[index]);
  return isSameMessage ? signed.slice(1, 1 + SIGNATURE_BYTES) : null;
}
