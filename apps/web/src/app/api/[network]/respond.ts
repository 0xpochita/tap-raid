import { PublicKey } from "@solana/web3.js";
import { after } from "next/server";
import { isObject } from "@/infrastructure/browser-store";
import { networkLabels, readNetwork } from "@/domain/network";
import { UnknownRaidError } from "@/infrastructure/meteora/onchain-raids";
import type { OnchainRaids } from "@/infrastructure/meteora/onchain-raids";
import { raidsOn } from "@/infrastructure/meteora/network-settings";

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

type NetworkParams = Promise<{ network: string }>;

export async function respond(
  params: NetworkParams,
  answer: (raids: OnchainRaids) => Promise<unknown>,
) {
  const network = readNetwork((await params).network);
  if (!network) return Response.json({ error: "This network does not exist" }, { status: 404 });
  try {
    const raids = raidsOn(network);
    if (!raids) {
      return Response.json({ error: `${networkLabels[network]} is not set up` }, { status: 503 });
    }
    after(() => raids.graduateWonRaids());
    return Response.json(await answer(raids), { headers: { "cache-control": "no-store" } });
  } catch (error) {
    if (error instanceof BadRequestError) {
      return Response.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof UnknownRaidError) {
      return Response.json({ error: "This raid does not exist" }, { status: 404 });
    }
    console.error(`A ${network} request failed`, error);
    return Response.json({ error: "Solana did not answer" }, { status: 502 });
  }
}
