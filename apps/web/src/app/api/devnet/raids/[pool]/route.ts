import { readAddress, respond } from "../../respond";

export async function GET(_: Request, { params }: RouteContext<"/api/devnet/raids/[pool]">) {
  const { pool } = await params;
  return respond(async (raids) => raids.read(readAddress(pool)));
}
