import type { Metadata } from "next";
import { HOME_DOC } from "@/application/docs-menu";
import { DocPage, describeDoc } from "./doc-page";

export const metadata: Metadata = describeDoc(HOME_DOC);

export default function DocsHome() {
  return <DocPage slug={HOME_DOC} />;
}
