import Image from "next/image";
import Link from "next/link";
import { ChristmasLights } from "../market/festive";
import { SnowCap } from "../snow/snow-cap";
import { Snowfall } from "../snow/snowfall";
import { DocMenu, FoldedDocMenu } from "./doc-menu";
import { DocSearch } from "./doc-search";

function WayBack() {
  return (
    <div className="mb-3 flex shrink-0 items-center justify-between pt-1 pl-1">
      <Link href="/" aria-label="Tap Raid home">
        <Image src="/logo.svg" alt="Tap Raid" width={134} height={30} priority unoptimized />
      </Link>
      <Link
        href="/"
        className="relative grid h-9 place-items-center rounded-full bg-red px-4 text-sm font-semibold text-panel"
      >
        <SnowCap size="button" />
        Play
      </Link>
    </div>
  );
}

export default function DocsLayout({ children }: LayoutProps<"/docs">) {
  return (
    <>
      <Snowfall />
      <ChristmasLights />
      <div className="mx-auto grid w-full max-w-[112rem] items-start gap-4 px-4 pt-5 pb-14 sm:px-6 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-8 xl:px-8 2xl:grid-cols-[18rem_minmax(0,1fr)] 2xl:gap-10">
        <aside className="rounded-2xl border border-line bg-panel p-3 lg:sticky lg:top-0 lg:flex lg:max-h-dvh lg:flex-col lg:rounded-none lg:border-0 lg:bg-transparent lg:px-0 lg:py-4">
          <WayBack />
          <DocSearch />
          <DocMenu />
          <FoldedDocMenu />
        </aside>
        {children}
      </div>
    </>
  );
}
