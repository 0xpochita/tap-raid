import type { ReactNode } from "react";
import { Snowfall } from "../snow/snowfall";
import { ChristmasLights } from "./festive";
import { SiteHeader } from "./site-header";
import type { PageName } from "./site-header";

type PageFrameProps = { current?: PageName; children: ReactNode };

export function PageFrame({ current, children }: PageFrameProps) {
  return (
    <>
      <Snowfall />
      <SiteHeader current={current} />
      <ChristmasLights />
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 pt-6 pb-14 tabular-nums sm:px-6">
        {children}
      </main>
    </>
  );
}

type PageShellProps = PageFrameProps & { title: string; intro: string };

export function PageShell({ current, title, intro, children }: PageShellProps) {
  return (
    <PageFrame current={current}>
      <div>
        <h1 className="text-4xl leading-none font-normal tracking-tight text-balance sm:text-6xl">
          {title}
        </h1>
        <p className="mt-3 max-w-xl text-lg text-pretty text-muted">{intro}</p>
      </div>
      {children}
    </PageFrame>
  );
}
