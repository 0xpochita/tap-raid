import { readDocSections } from "@/infrastructure/doc-files";

export const GET = () => Response.json(readDocSections());
