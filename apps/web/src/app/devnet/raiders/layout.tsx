import { PageFrame } from "../../market/page-shell";

export default function RaidersLayout({ children }: LayoutProps<"/devnet/raiders">) {
  return (
    <PageFrame network="devnet" current="Raiders">
      {children}
    </PageFrame>
  );
}
