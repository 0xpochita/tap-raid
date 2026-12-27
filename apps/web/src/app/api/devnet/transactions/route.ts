import { readFields, readOwner, readString, respond } from "../respond";

export async function POST(request: Request) {
  return respond(async (raids) => {
    const fields = await readFields(request);
    return raids.submit({
      owner: readOwner(fields).toBase58(),
      message: readString(fields.message),
      seal: readString(fields.seal),
      signature: readString(fields.signature),
    });
  });
}
