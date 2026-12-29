"use client";

import { useEffect, useState } from "react";

export type PageHeading = { id: string; text: string; level: 2 | 3 };

const READING_LINE = 80;

function currentHeading(headings: PageHeading[]) {
  const { scrollHeight, clientHeight, scrollTop } = document.documentElement;
  const isAtEnd = scrollTop > 0 && scrollHeight - clientHeight - scrollTop < 2;
  if (isAtEnd) return headings.at(-1)?.id;
  const passed = headings.findLast(({ id }) => {
    const heading = document.getElementById(id);
    return heading !== null && heading.getBoundingClientRect().top < READING_LINE;
  });
  return (passed ?? headings.at(0))?.id;
}

export function OnThisPage({ headings }: { headings: PageHeading[] }) {
  const [current, setCurrent] = useState(headings.at(0)?.id);

  useEffect(() => {
    const follow = () => setCurrent(currentHeading(headings));
    follow();
    window.addEventListener("scroll", follow, { passive: true });
    return () => window.removeEventListener("scroll", follow);
  }, [headings]);

  return (
    <nav aria-label="On this page">
      <p className="mb-2 text-sm font-semibold 2xl:text-[15px]">On this page</p>
      <ul className="border-l-2 border-line text-sm 2xl:text-[15px]">
        {headings.map(({ id, text, level }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={id === current ? "location" : undefined}
              className={`-ml-0.5 block border-l-2 border-transparent py-1 text-muted hover:text-ink aria-[current=location]:border-red aria-[current=location]:font-semibold aria-[current=location]:text-ink ${
                level === 3 ? "pl-6" : "pl-3"
              }`}
            >
              {text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
