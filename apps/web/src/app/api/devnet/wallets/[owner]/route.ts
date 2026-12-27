import { readOwner, respond } from "../../respond";

export async function GET(_: Request, { params }: RouteContext<"/api/devnet/wallets/[owner]">) {
  const { owner } = await params;
  return respond(async (raids) => ({ sol: await raids.balance(readOwner({ owner })) }));
}
