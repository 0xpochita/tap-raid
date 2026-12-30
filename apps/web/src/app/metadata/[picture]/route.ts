import { SITE, picturePath, pictures, readPicture } from "@/domain/pictures";

const NOT_FOUND = 404;

export const generateStaticParams = () => pictures.map((picture) => ({ picture }));

export async function GET(_: Request, { params }: RouteContext<"/metadata/[picture]">) {
  const picture = readPicture((await params).picture);
  if (!picture) return Response.json({ error: "No such picture" }, { status: NOT_FOUND });
  return Response.json({
    description: "A coin launched as a boss fight on Tap Raid, with a Meteora bonding curve.",
    image: `${SITE}${picturePath(picture)}`,
    external_url: SITE,
  });
}
