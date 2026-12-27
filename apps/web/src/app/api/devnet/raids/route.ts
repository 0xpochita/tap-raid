import { connection } from "next/server";
import { respond } from "../respond";

export async function GET() {
  await connection();
  return respond((raids) => raids.list());
}
