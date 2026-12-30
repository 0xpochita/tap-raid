import type { ReactNode } from "react";
import type { NetworkName } from "@/domain/network";
import { NetworkProvider } from "../network";
import { Snowfall } from "../snow/snowfall";
import { ChristmasLights } from "./festive";
import { SiteHeader } from "./site-header";
import type { PageName } from "./site-header";

type PageFrameProps = { network: NetworkName; current?: PageName; children: ReactNode };

export function PageFrame({ network, current, children }: PageFrameProps) {
  return (
    <NetworkProvider network={network}>
      <Snowfall />
      <SiteHeader network={network} current={current} />
      <ChristmasLights />
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 pt-6 pb-14 tabular-nums sm:px-6">
        {children}
      </main>
    </NetworkProvider>
  );
}

type PageIntroProps = { title: string; intro: string };

export function PageIntro({ title, intro }: PageIntroProps) {
  return (
    <div>
      <h1 className="text-4xl leading-none font-normal tracking-tight text-balance sm:text-6xl">
        {title}
      </h1>
      <p className="mt-3 max-w-xl text-lg text-pretty text-muted">{intro}</p>
    </div>
  );
}

export function PageShell({
  network, current, title, intro, children,
}: PageFrameProps & PageIntroProps) {
  return (
    <PageFrame network={network} current={current}>
      <PageIntro title={title} intro={intro} />
      {children}
    </PageFrame>
  );
}
