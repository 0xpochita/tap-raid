import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HOME_DOC, docPages } from "@/application/docs-menu";
import { DocPage, describeDoc } from "../doc-page";

export const generateStaticParams = () =>
  docPages.filter(({ slug }) => slug !== HOME_DOC).map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: PageProps<"/docs/[slug]">): Promise<Metadata> {
  return describeDoc((await params).slug);
}

export default async function DocsPage({ params }: PageProps<"/docs/[slug]">) {
  const { slug } = await params;
  if (slug === HOME_DOC) notFound();
  return <DocPage slug={slug} />;
}
