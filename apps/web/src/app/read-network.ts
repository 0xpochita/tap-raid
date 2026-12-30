import { notFound } from "next/navigation";
import { networks, readNetwork } from "@/domain/network";

export const networkParams = () => networks.map((network) => ({ network }));

export const networkOf = async (params: Promise<{ network: string }>) =>
  readNetwork((await params).network) ?? notFound();
