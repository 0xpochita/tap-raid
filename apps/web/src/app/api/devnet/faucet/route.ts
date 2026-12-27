import { readFields, readOwner, respond } from "../respond";

export async function POST(request: Request) {
  return respond(async (raids) => raids.fund(readOwner(await readFields(request))));
}
