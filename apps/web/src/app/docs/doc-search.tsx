"use client";

import { AnimatePresence } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { docPath } from "@/application/docs-menu";
import { searchDocs } from "@/application/docs";
import type { DocSection } from "@/application/docs";
import { loadDocSections } from "@/infrastructure/http-docs";
import { Dialog } from "../dialog";
import { SearchMark } from "./icons";

const hrefOf = ({ slug, id }: DocSection) => `${docPath(slug)}${id && `#${id}`}`;

const focusOnOpen = (input: HTMLInputElement | null) => input?.setAttribute("autofocus", "");

const hints = ["Type a word, for example trap, fee or wallet.", "Reading the docs..."];

function SearchDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [sections, setSections] = useState<DocSection[] | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState(0);
  const results = searchDocs(sections ?? [], query);

  useEffect(() => {
    let isCurrent = true;
    loadDocSections().then(
      (found) => {
        if (isCurrent) setSections(found);
      },
      (error: unknown) => {
        console.warn("The docs are not searchable", error);
        if (isCurrent) setHasFailed(true);
      },
    );
    return () => {
      isCurrent = false;
    };
  }, []);

  const open = (section: DocSection) => {
    router.push(hrefOf(section));
    onClose();
  };

  const hint = hasFailed
    ? "The search did not load. Close it and try again."
    : query.trim() === ""
      ? hints[0]
      : sections
        ? "Nothing found. Try another word."
        : hints[1];

  return (
    <Dialog title="Search docs" onClose={onClose}>
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          const section = results.at(picked);
          if (section) open(section);
        }}
      >
        <input
          type="search"
          ref={focusOnOpen}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPicked(0);
          }}
          onKeyDown={(event) => {
            const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
            if (!step || results.length === 0) return;
            event.preventDefault();
            setPicked((picked + step + results.length) % results.length);
          }}
          placeholder="What are you looking for?"
          aria-label="Search docs"
          autoComplete="off"
          className="h-12 w-full rounded-xl border border-line bg-snow px-4 text-base outline-none placeholder:text-muted focus:border-red"
        />
      </form>
      {results.length === 0 ? (
        <p role="status" className="px-1 pt-3 text-sm text-muted">
          {hint}
        </p>
      ) : (
        <ul className="mt-2 max-h-[55dvh] overflow-y-auto">
          {results.map((section, index) => (
            <li key={hrefOf(section)}>
              <button
                onClick={() => open(section)}
                onPointerMove={() => setPicked(index)}
                aria-current={index === picked}
                className="w-full rounded-lg px-3 py-2 text-left aria-[current=true]:bg-snow"
              >
                <span className="block font-semibold">{section.heading || section.page}</span>
                <span className="block truncate text-sm text-muted">
                  {section.heading && `${section.page}: `}
                  {section.text}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  );
}

const neverChanges = () => () => undefined;
const isApple = () => /Mac|iPhone|iPad/.test(navigator.userAgent);

export function DocSearch() {
  const [isOpen, setIsOpen] = useState(false);
  const hasCommandKey = useSyncExternalStore(neverChanges, isApple, () => false);

  useEffect(() => {
    const openByKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      setIsOpen(true);
    };
    window.addEventListener("keydown", openByKey);
    return () => window.removeEventListener("keydown", openByKey);
  }, []);

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex h-11 w-full shrink-0 items-center gap-2.5 rounded-xl border border-line bg-snow px-3 text-sm text-muted hover:border-red lg:bg-panel"
      >
        <SearchMark className="size-4" />
        Search docs
        <kbd className="ml-auto rounded-md border border-line bg-snow px-1.5 py-0.5 font-sans text-xs max-lg:hidden">
          {hasCommandKey ? "⌘ K" : "Ctrl K"}
        </kbd>
      </button>
      <AnimatePresence>
        {isOpen && <SearchDialog key="search" onClose={() => setIsOpen(false)} />}
      </AnimatePresence>
    </>
  );
}
