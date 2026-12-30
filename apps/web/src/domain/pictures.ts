export const pictures = [
  "gift", "cocoa", "snow", "deer", "cane", "berry",
  "elf", "sleigh", "jingle", "ginger", "coal", "pole",
] as const;

export type Picture = (typeof pictures)[number];

export const SITE = "https://tap-raid.vercel.app";

const FIRST_SCHEME = "tap-raid:";

export const picturePath = (picture: Picture) => `/coins/${picture}.webp`;

export const pictureUri = (picture: Picture) => `${SITE}/metadata/${picture}`;

export const readPicture = (text: string) =>
  pictures.find((picture) =>
    [picture, `${FIRST_SCHEME}${picture}`, pictureUri(picture)].includes(text),
  ) ?? null;
