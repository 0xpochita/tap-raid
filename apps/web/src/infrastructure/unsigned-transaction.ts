const SIGNATURE_BYTES = 64;
const ONE_SIGNATURE = 1;

export const wrapMessage = (message: Uint8Array) =>
  Uint8Array.from([ONE_SIGNATURE, ...new Uint8Array(SIGNATURE_BYTES), ...message]);

export function readSignature(signed: Uint8Array, message: Uint8Array) {
  const start = 1 + SIGNATURE_BYTES;
  const kept = signed.subarray(start);
  const isSameMessage =
    signed[0] === ONE_SIGNATURE &&
    kept.length === message.length &&
    kept.every((byte, index) => byte === message[index]);
  return isSameMessage ? signed.slice(1, start) : null;
}
