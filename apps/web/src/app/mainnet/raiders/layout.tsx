import { PageFrame } from "../../market/page-shell";

export default function RaidersLayout({ children }: LayoutProps<"/mainnet/raiders">) {
  return (
    <PageFrame network="mainnet" current="Raiders">
      {children}
    </PageFrame>
  );
}
