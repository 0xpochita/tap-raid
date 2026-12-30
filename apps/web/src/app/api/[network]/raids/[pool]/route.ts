import { readAddress, respond } from "../../respond";

export async function GET(_: Request, { params }: RouteContext<"/api/[network]/raids/[pool]">) {
  const { pool } = await params;
  return respond(params, async (raids) => raids.read(readAddress(pool)));
}
