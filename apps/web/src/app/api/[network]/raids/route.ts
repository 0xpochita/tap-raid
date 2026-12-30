import { findLaunchProblem } from "@/domain/launch";
import { readPicture } from "@/domain/pictures";
import { BadRequestError, readFields, readOwner, readString, respond } from "../respond";

export async function POST(
  request: Request,
  { params }: RouteContext<"/api/[network]/raids">,
) {
  return respond(params, async (raids) => {
    const fields = await readFields(request);
    const name = readString(fields.name).trim();
    const symbol = readString(fields.symbol);
    const picture = readPicture(readString(fields.picture));
    const taken = (await raids.list()).map((raid) => raid.symbol);
    const problem = findLaunchProblem({ name, symbol }, taken);
    if (problem) throw new BadRequestError(problem);
    if (!picture) throw new BadRequestError("Pick one of the pictures");
    return raids.launch(readOwner(fields), {
      name,
      symbol,
      picture,
      hasOpeningBuy: fields.hasOpeningBuy === true,
    });
  });
}
