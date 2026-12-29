import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { docPath, placeOf } from "@/application/docs-menu";
import { readDoc } from "@/infrastructure/doc-files";
import { SnowCap } from "../snow/snow-cap";
import { DocBlocks } from "./doc-blocks";
import { OnThisPage } from "./on-this-page";
import { PageTools } from "./page-tools";

export function describeDoc(slug: string): Metadata {
  const doc = readDoc(slug);
  return doc ? { title: `${doc.title} | Tap Raid docs`, description: doc.summary } : {};
}

type NeighbourProps = { label: string; page: { slug: string; title: string } | null };

function Neighbour({ label, page }: NeighbourProps) {
  if (!page) return <span className="max-sm:hidden" />;
  return (
    <Link
      href={docPath(page.slug)}
      className={`rounded-xl border border-line bg-panel px-4 py-3 hover:border-red ${
        label === "Next" ? "sm:text-right" : ""
      }`}
    >
      <span className="block text-sm text-muted">{label}</span>
      <span className="font-semibold">{page.title}</span>
    </Link>
  );
}

export function DocPage({ slug }: { slug: string }) {
  const doc = readDoc(slug);
  const place = placeOf(slug);
  if (!doc || !place) notFound();
  const headings = doc.blocks.filter((block) => block.kind === "heading");

  return (
    <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_13rem] xl:gap-8 2xl:grid-cols-[minmax(0,1fr)_15rem] 2xl:gap-10">
      <main className="min-w-0">
        <article className="relative rounded-2xl border border-line bg-panel px-5 pt-10 pb-8 sm:px-10 sm:pt-12 sm:pb-10 2xl:px-20 2xl:pt-14 2xl:text-[17px]">
          <SnowCap />
          <p className="text-sm text-muted">{place.section}</p>
          <h1 className="mt-1 text-4xl leading-none font-normal tracking-tight text-balance sm:text-5xl">
            {doc.title}
          </h1>
          <p className="mt-3 text-lg text-pretty text-muted 2xl:mt-4 2xl:text-xl">{doc.summary}</p>
          <DocBlocks blocks={doc.blocks} />
          <div className="mt-10 border-t border-line pt-4 xl:hidden">
            <PageTools slug={slug} />
          </div>
        </article>
        <nav aria-label="More pages" className="mt-4 grid gap-3 sm:grid-cols-2">
          <Neighbour label="Previous" page={place.previous} />
          <Neighbour label="Next" page={place.next} />
        </nav>
      </main>
      <aside className="sticky top-0 flex max-h-dvh flex-col gap-4 overflow-y-auto py-5 max-xl:hidden">
        {headings.length > 0 && <OnThisPage key={slug} headings={headings} />}
        <PageTools key={`${slug}-tools`} slug={slug} />
      </aside>
    </div>
  );
}
