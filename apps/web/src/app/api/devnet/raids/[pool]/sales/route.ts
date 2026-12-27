import { readAddress, readFields, readOwner, respond } from "../../../respond";

export async function POST(
  request: Request,
  { params }: RouteContext<"/api/devnet/raids/[pool]/sales">,
) {
  const { pool } = await params;
  return respond(async (raids) =>
    raids.sell(readAddress(pool), readOwner(await readFields(request))),
  );
}
