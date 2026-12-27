import type { NextRequest } from "next/server";
import { BadRequestError, readFields, readNumber, readOwner, respond } from "../respond";

const LARGEST_SOL = 10;

function readSol(value: unknown) {
  const sol = readNumber(value);
  if (sol === 0 || sol > LARGEST_SOL) throw new BadRequestError("Pay between 0 and 10 SOL");
  return sol;
}

export async function GET(request: NextRequest) {
  const sol = Number(request.nextUrl.searchParams.get("sol"));
  return respond(async (raids) => ({ received: await raids.quotePlayToken(readSol(sol)) }));
}

export async function POST(request: Request) {
  return respond(async (raids) => {
    const fields = await readFields(request);
    return raids.buyPlayToken(readOwner(fields), readSol(fields.sol));
  });
}
