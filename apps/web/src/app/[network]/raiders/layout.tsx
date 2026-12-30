import { PageFrame } from "../../market/page-shell";
import { networkOf } from "../../read-network";

export default async function RaidersLayout({ params, children }: LayoutProps<"/[network]/raiders">) {
  return (
    <PageFrame network={await networkOf(params)} current="Raiders">
      {children}
    </PageFrame>
  );
}
