import { HomePage } from "../market/home-page";
import { networkOf, networkParams } from "../read-network";

export const generateStaticParams = networkParams;

export default async function NetworkHome({ params }: PageProps<"/[network]">) {
  return <HomePage network={await networkOf(params)} />;
}
