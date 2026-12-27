export const pictures = [
  "gift", "cocoa", "snow", "deer", "cane", "berry",
  "elf", "sleigh", "jingle", "ginger", "coal", "pole",
] as const;

export type Picture = (typeof pictures)[number];

const SCHEME = "tap-raid:";

export const picturePath = (picture: Picture) => `/coins/${picture}.webp`;

export const pictureUri = (picture: Picture) => `${SCHEME}${picture}`;

export const readPicture = (text: string) =>
  pictures.find((picture) => text === picture || text === pictureUri(picture)) ?? null;
