import Image from "next/image";
import Link from "next/link";
import { LoginButton } from "../login/login-button";
import { ProfileLink } from "../profile/profile-link";
import { SnowCap } from "../snow/snow-cap";

const pages = [
  { name: "Raids", path: "/" },
  { name: "Raiders", path: "/raiders" },
  { name: "How it works", path: "/how-it-works" },
] as const;

export type PageName = (typeof pages)[number]["name"] | "Launch coin" | "Profile";

function Menu({ current }: { current?: PageName }) {
  return (
    <>
      {pages.map(({ name, path }) => (
        <Link
          key={name}
          href={path}
          aria-current={name === current ? "page" : undefined}
          className="grid h-10 place-items-center rounded-full px-2.5 text-sm md:px-3.5 font-semibold whitespace-nowrap text-muted hover:text-ink aria-[current=page]:bg-snow aria-[current=page]:text-ink"
        >
          {name}
        </Link>
      ))}
      <Link
        href="/launch"
        aria-current={current === "Launch coin" ? "page" : undefined}
        className="relative ml-1 grid h-10 place-items-center rounded-full bg-red px-3.5 text-sm md:px-4 font-semibold whitespace-nowrap text-panel hover:bg-red/85"
      >
        <SnowCap size="button" />
        Launch coin
      </Link>
    </>
  );
}

export function SiteHeader({ current }: { current?: PageName }) {
  return (
    <>
      <header className="sticky top-0 z-10 border-b border-line bg-panel">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:gap-3 sm:px-6">
          <Link href="/" aria-label="Tap Raid home" className="mr-auto shrink-0 md:mr-3">
            <Image
              src="/logo.svg"
              alt="Tap Raid"
              width={134}
              height={30}
              priority
              unoptimized
              className="max-sm:w-28"
            />
          </Link>
          <nav aria-label="Main" className="mr-auto hidden items-center md:flex">
            <Menu current={current} />
          </nav>
          <p className="rounded-full border border-red px-2 py-1.5 text-[11px] sm:px-3 sm:text-xs font-semibold whitespace-nowrap text-red">
            DEVNET<span className="max-sm:hidden">: test money</span>
          </p>
          <LoginButton />
          <ProfileLink isCurrent={current === "Profile"} />
        </div>
      </header>
      <nav
        aria-label="Main"
        className="flex items-center justify-between border-b border-line bg-panel px-1.5 pt-2.5 pb-1.5 md:hidden"
      >
        <Menu current={current} />
      </nav>
    </>
  );
}
