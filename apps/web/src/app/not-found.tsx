import Image from "next/image";
import Link from "next/link";
import { homeNetwork } from "@/infrastructure/meteora/network-settings";
import { pathsOn } from "./market/format";
import { PageFrame } from "./market/page-shell";
import { SnowCap } from "./snow/snow-cap";

export default function NotFound() {
  return (
    <PageFrame network={homeNetwork()}>
      <section className="flex flex-col items-center gap-4 rounded-3xl border border-line bg-panel p-8 text-center">
        <Image src="/mascots/krampus-taunting.webp" alt="Krampus" width={140} height={140} unoptimized />
        <h1 className="text-4xl leading-none font-normal tracking-tight sm:text-5xl">
          Krampus took this page
        </h1>
        <p className="max-w-md text-pretty text-muted">
          This raid or raider is not on this network. The address may have a typo, or it never existed.
        </p>
        <Link
          href={pathsOn(homeNetwork()).home}
          className="relative rounded-full bg-red px-8 py-3.5 font-semibold text-panel"
        >
          <SnowCap size="button" />
          See all raids
        </Link>
      </section>
    </PageFrame>
  );
}
