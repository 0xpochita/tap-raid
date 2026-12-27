import { readAddress, readOwner, respond } from "../../../../respond";

export async function GET(
  _: Request,
  { params }: RouteContext<"/api/devnet/raids/[pool]/holdings/[owner]">,
) {
  const { pool, owner } = await params;
  return respond(async (raids) => ({
    coins: await raids.holding(readAddress(pool), readOwner({ owner })),
  }));
}
