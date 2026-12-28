import Image from "next/image";
import Link from "next/link";
import { LoginButton } from "../login/login-button";
import { ProfileLink } from "../profile/profile-link";
import { SnowCap } from "../snow/snow-cap";
import { NetworkBadge } from "./network-badge";

const pages = [
  { name: "Raids", path: "/" },
  { name: "Raiders", path: "/raiders" },
  { name: "How it works", path: "/how-it-works" },
  { name: "Docs", path: "/docs" },
] as const;

export type PageName = (typeof pages)[number]["name"] | "Launch coin" | "Profile";

function PageLinks({ current }: { current?: PageName }) {
  return pages.map(({ name, path }) => (
    <Link
      key={name}
      href={path}
      aria-current={name === current ? "page" : undefined}
      className="grid h-10 place-items-center rounded-full px-2 text-sm font-semibold whitespace-nowrap text-muted hover:text-ink aria-[current=page]:bg-snow aria-[current=page]:text-ink sm:px-3.5"
    >
      {name}
    </Link>
  ));
}

function LaunchLink({ current }: { current?: PageName }) {
  return (
    <Link
      href="/launch"
      aria-current={current === "Launch coin" ? "page" : undefined}
      className="relative grid h-10 place-items-center rounded-full bg-red px-3.5 text-sm font-semibold whitespace-nowrap text-panel lg:h-11 lg:px-5"
    >
      <SnowCap size="button" />
      <span>
        Launch<span className="max-sm:hidden"> coin</span>
      </span>
    </Link>
  );
}

export function SiteHeader({ current }: { current?: PageName }) {
  return (
    <>
      <header className="sticky top-0 z-10 border-b border-line bg-panel">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-4">
          <div className="flex items-center gap-2 sm:gap-3">
            <Link href="/" aria-label="Tap Raid home" className="shrink-0">
              <Image
                src="/logo.svg"
                alt="Tap Raid"
                width={134}
                height={30}
                priority
                unoptimized
                className="max-sm:w-24"
              />
            </Link>
            <NetworkBadge />
          </div>
          <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
            <PageLinks current={current} />
          </nav>
          <div className="flex items-center justify-end gap-3">
            <div className="hidden lg:block">
              <LaunchLink current={current} />
            </div>
            <div className="flex h-11 shrink-0 items-stretch rounded-full border border-line">
              <ProfileLink isCurrent={current === "Profile"} />
              <LoginButton />
            </div>
          </div>
        </div>
      </header>
      <nav
        aria-label="Main"
        className="flex items-center border-b border-line bg-panel pt-2.5 pr-4 pb-1.5 pl-1.5 sm:gap-1 sm:pr-6 sm:pl-2.5 lg:hidden"
      >
        <PageLinks current={current} />
        <div className="ml-auto">
          <LaunchLink current={current} />
        </div>
      </nav>
    </>
  );
}
