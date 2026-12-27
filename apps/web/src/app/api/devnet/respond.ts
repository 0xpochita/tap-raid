import { PublicKey } from "@solana/web3.js";
import { after } from "next/server";
import { isObject } from "@/infrastructure/browser-store";
import { UnknownRaidError } from "@/infrastructure/meteora/devnet-raids";
import type { DevnetRaids } from "@/infrastructure/meteora/devnet-raids";
import { devnetRaids } from "@/infrastructure/meteora/devnet-settings";

export class BadRequestError extends Error {}

export type Fields = Record<string, unknown>;

export function readAddress(value: unknown) {
  if (typeof value !== "string") throw new BadRequestError("An address is missing");
  try {
    return new PublicKey(value);
  } catch {
    throw new BadRequestError("That is not a Solana address");
  }
}

export function readOwner({ owner }: Fields) {
  const address = readAddress(owner);
  if (!PublicKey.isOnCurve(address.toBytes())) {
    throw new BadRequestError("That address is not a wallet");
  }
  return address;
}

export function readNumber(value: unknown) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new BadRequestError("A number is missing");
  }
  return value;
}

export function readString(value: unknown) {
  if (typeof value !== "string" || value === "") throw new BadRequestError("A field is missing");
  return value;
}

export async function readFields(request: Request): Promise<Fields> {
  try {
    const body: unknown = await request.json();
    if (isObject(body)) return body;
  } catch {
    throw new BadRequestError("The request is not JSON");
  }
  throw new BadRequestError("The request is not an object");
}

export async function respond(answer: (raids: DevnetRaids) => Promise<unknown>) {
  const raids = devnetRaids();
  if (!raids) return Response.json({ error: "Devnet is not set up" }, { status: 503 });
  after(() => raids.graduateWonRaids());
  try {
    return Response.json(await answer(raids), { headers: { "cache-control": "no-store" } });
  } catch (error) {
    if (error instanceof BadRequestError) {
      return Response.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof UnknownRaidError) {
      return Response.json({ error: "This raid does not exist" }, { status: 404 });
    }
    console.error("A devnet request failed", error);
    return Response.json({ error: "Devnet did not answer" }, { status: 502 });
  }
}
