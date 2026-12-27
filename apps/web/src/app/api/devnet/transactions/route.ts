import { readFields, readString, respond } from "../respond";

export async function POST(request: Request) {
  return respond(async (raids) => {
    const fields = await readFields(request);
    return raids.submit({
      transaction: readString(fields.transaction),
      seal: readString(fields.seal),
      signature: readString(fields.signature),
    });
  });
}
