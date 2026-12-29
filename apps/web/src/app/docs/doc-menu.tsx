"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { docMenu, docPages, docPath } from "@/application/docs-menu";
import { Chevron } from "./icons";

function MenuSections({ path }: { path: string }) {
  return docMenu.map(({ title, pages }) => (
    <details key={title} open className="group/section">
      <summary className="flex h-9 cursor-pointer list-none items-center justify-between rounded-lg px-2.5 text-sm font-semibold hover:bg-snow lg:hover:bg-panel 2xl:h-10 2xl:text-[15px] [&::-webkit-details-marker]:hidden">
        {title}
        <Chevron className="size-4 text-muted group-open/section:rotate-180" />
      </summary>
      <ul className="mb-2 ml-3 border-l border-line pl-1.5">
        {pages.map((page) => {
          const href = docPath(page.slug);
          return (
            <li key={page.slug}>
              <Link
                href={href}
                aria-current={href === path ? "page" : undefined}
                className="block rounded-lg px-2.5 py-1.5 text-sm text-muted hover:text-ink 2xl:py-2 2xl:text-[15px] aria-[current=page]:bg-red aria-[current=page]:font-semibold aria-[current=page]:text-panel"
              >
                {page.title}
              </Link>
            </li>
          );
        })}
      </ul>
    </details>
  ));
}

export function DocMenu() {
  const path = usePathname();
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const menu = ref.current;
    const current = menu?.querySelector<HTMLElement>("[aria-current=page]");
    if (!menu || !current) return;
    const box = menu.getBoundingClientRect();
    const link = current.getBoundingClientRect();
    const isHidden = link.top < box.top || link.bottom > box.bottom;
    if (isHidden) menu.scrollTop += link.top - box.top - box.height / 2;
  }, [path]);

  return (
    <nav
      ref={ref}
      aria-label="Docs"
      className="mt-2 hidden min-h-0 flex-1 overflow-y-auto overscroll-contain lg:block"
    >
      <MenuSections path={path} />
    </nav>
  );
}

export function FoldedDocMenu() {
  const path = usePathname();
  const current = docPages.find(({ slug }) => docPath(slug) === path);
  return (
    <details key={path} className="group/menu mt-2 lg:hidden">
      <summary className="flex h-11 cursor-pointer list-none items-center justify-between rounded-xl px-2.5 font-semibold hover:bg-snow [&::-webkit-details-marker]:hidden">
        {current?.title ?? "All pages"}
        <Chevron className="size-5 text-muted group-open/menu:rotate-180" />
      </summary>
      <nav aria-label="Docs" className="pt-1">
        <MenuSections path={path} />
      </nav>
    </details>
  );
}
