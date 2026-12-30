import { decodeBase58 } from "@/infrastructure/base58";
import { BadRequestError, respond } from "../../respond";

const SIGNATURE = /^[1-9A-HJ-NP-Za-km-z]{64,88}$/;
const SIGNATURE_BYTES = 64;

function readSignature(text: string) {
  if (!SIGNATURE.test(text) || decodeBase58(text).length !== SIGNATURE_BYTES) {
    throw new BadRequestError("That is not a transaction");
  }
  return text;
}

export async function GET(
  _: Request,
  { params }: RouteContext<"/api/[network]/transactions/[signature]">,
) {
  const { signature } = await params;
  return respond(params, async (raids) => raids.confirm(readSignature(signature)));
}
