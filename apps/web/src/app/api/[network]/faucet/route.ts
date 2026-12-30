import { readFields, readOwner, respond } from "../respond";

export async function POST(
  request: Request,
  { params }: RouteContext<"/api/[network]/faucet">,
) {
  return respond(params, async (raids) => raids.fund(readOwner(await readFields(request))));
}
