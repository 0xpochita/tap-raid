"use client";

import { useState } from "react";
import { loadMarkdown, markdownPath } from "@/infrastructure/http-docs";
import { CopyMark, PageMark } from "./icons";

const tool = "flex items-center gap-2 py-1 text-sm text-muted hover:text-red 2xl:text-[15px]";

const labels = { ready: "Copy as Markdown", copied: "Copied", failed: "Not copied. Try again" };

export function PageTools({ slug }: { slug: string }) {
  const [state, setState] = useState<keyof typeof labels>("ready");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(await loadMarkdown(slug));
      setState("copied");
    } catch (error) {
      console.warn("The page was not copied", error);
      setState("failed");
    }
  };

  return (
    <div className="flex flex-wrap gap-x-5 xl:flex-col">
      <button onClick={copy} className={tool}>
        <CopyMark className="size-4" />
        <span role="status">{labels[state]}</span>
      </button>
      <a href={markdownPath(slug)} target="_blank" rel="noreferrer" className={tool}>
        <PageMark className="size-4" />
        View Markdown
      </a>
    </div>
  );
}
