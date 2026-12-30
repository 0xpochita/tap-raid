import { readAddress, readFields, readNumber, readOwner, respond } from "../../../respond";

export async function POST(
  request: Request,
  { params }: RouteContext<"/api/[network]/raids/[pool]/taps">,
) {
  const { pool } = await params;
  return respond(params, async (raids) => {
    const fields = await readFields(request);
    return raids.tap(readAddress(pool), readOwner(fields), {
      row: readNumber(fields.row),
      column: readNumber(fields.column),
      amount: readNumber(fields.amount),
      isStrike: fields.isStrike === true,
    });
  });
}
