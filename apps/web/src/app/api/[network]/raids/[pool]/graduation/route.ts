import { readAddress, readFields, readOwner, respond } from "../../../respond";

export async function POST(
  request: Request,
  { params }: RouteContext<"/api/[network]/raids/[pool]/graduation">,
) {
  const { pool } = await params;
  return respond(params, async (raids) =>
    raids.network === "mainnet"
      ? raids.graduation(readAddress(pool), readOwner(await readFields(request)))
      : raids.graduate(readAddress(pool)),
  );
}
