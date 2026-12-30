import { readOwner, respond } from "../../respond";

export async function GET(_: Request, { params }: RouteContext<"/api/[network]/wallets/[owner]">) {
  const { owner } = await params;
  return respond(params, async (raids) => ({ sol: await raids.balance(readOwner({ owner })) }));
}
