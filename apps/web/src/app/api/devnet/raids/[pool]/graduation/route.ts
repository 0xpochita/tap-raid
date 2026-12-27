import { readAddress, respond } from "../../../respond";

export async function POST(
  _: Request,
  { params }: RouteContext<"/api/devnet/raids/[pool]/graduation">,
) {
  const { pool } = await params;
  return respond(async (raids) => raids.graduate(readAddress(pool)));
}
