import { readAddress, readOwner, respond } from "../../../../respond";

export async function GET(
  _: Request,
  { params }: RouteContext<"/api/[network]/raids/[pool]/holdings/[owner]">,
) {
  const { pool, owner } = await params;
  return respond(params, async (raids) => ({
    coins: await raids.holding(readAddress(pool), readOwner({ owner })),
  }));
}
