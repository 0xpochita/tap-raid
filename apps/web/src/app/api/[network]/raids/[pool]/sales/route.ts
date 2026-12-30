import { readAddress, readFields, readOwner, respond } from "../../../respond";

export async function POST(
  request: Request,
  { params }: RouteContext<"/api/[network]/raids/[pool]/sales">,
) {
  const { pool } = await params;
  return respond(params, async (raids) =>
    raids.sell(readAddress(pool), readOwner(await readFields(request))),
  );
}
