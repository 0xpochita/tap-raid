import { docPages } from "@/application/docs-menu";
import { readMarkdown } from "@/infrastructure/doc-files";

const NOT_FOUND = 404;

export const generateStaticParams = () => docPages.map(({ slug }) => ({ slug }));

export async function GET(_: Request, { params }: RouteContext<"/docs/markdown/[slug]">) {
  const markdown = readMarkdown((await params).slug);
  if (markdown === null) return new Response("No such page", { status: NOT_FOUND });
  return new Response(markdown, { headers: { "content-type": "text/markdown; charset=utf-8" } });
}
