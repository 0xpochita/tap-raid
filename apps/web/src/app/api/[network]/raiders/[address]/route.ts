import { describeCareers } from "@/application/career";
import { readOwner, respond } from "../../respond";

export async function GET(
  _: Request,
  { params }: RouteContext<"/api/[network]/raiders/[address]">,
) {
  const { address } = await params;
  return respond(params, async (raids) => {
    const owner = readOwner({ owner: address }).toBase58();
    const careers = describeCareers(await raids.list());
    const place = careers.findIndex((career) => career.address === owner);
    return place < 0 ? null : { career: careers[place], rank: place + 1 };
  });
}
