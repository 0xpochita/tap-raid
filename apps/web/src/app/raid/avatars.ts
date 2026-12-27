import { palette } from "./palette";

type Pen = CanvasRenderingContext2D;

export type AvatarStyle = {
  x: number;
  y: number;
  radius: number;
  ring: string;
  isDotted?: boolean;
  opacity?: number;
  hasHat?: boolean;
};

const TOKENS = [
  "sol", "met", "jup", "bonk", "wif", "pengu", "pump", "usdc",
  "jto", "pyth", "ray", "popcat", "orca", "kmno", "hnt",
];
const RING_WIDTH = 0.14;
const HAT = "/mascots/santa-hat.webp";

const images = new Map<string, HTMLImageElement>();

export const avatarName = (avatar: number) =>
  avatar < TOKENS.length
    ? `${TOKENS[avatar].toUpperCase()} logo`
    : `Trader ${avatar - TOKENS.length + 1}`;

const picturePath = (avatar: number) =>
  avatar < TOKENS.length
    ? `/tokens/${TOKENS[avatar]}.webp`
    : `/portraits/${avatar - TOKENS.length}.webp`;

function imageAt(path: string) {
  const known = images.get(path);
  if (known) return known;
  const image = new Image();
  image.src = path;
  images.set(path, image);
  return image;
}

export function pictureAt(path: string) {
  const image = imageAt(path);
  return image.complete && image.naturalWidth > 0 ? image : null;
}

export async function loadAvatar(avatar: number, hasHat: boolean) {
  const paths = hasHat ? [picturePath(avatar), HAT] : [picturePath(avatar)];
  await Promise.all(paths.map((path) => imageAt(path).decode()));
}

export function drawAvatar(pen: Pen, avatar: number, style: AvatarStyle) {
  const { x, y, radius, ring, isDotted = false, opacity = 1, hasHat = false } = style;
  const picture = pictureAt(picturePath(avatar));
  pen.save();
  pen.globalAlpha *= opacity;
  pen.translate(x, y);
  pen.beginPath();
  pen.arc(0, 0, radius, 0, Math.PI * 2);
  pen.fillStyle = palette.panel;
  pen.fill();
  if (picture) {
    pen.save();
    pen.clip();
    pen.imageSmoothingQuality = "high";
    pen.drawImage(picture, -radius, -radius, radius * 2, radius * 2);
    pen.restore();
  }
  pen.strokeStyle = ring;
  pen.lineWidth = radius * RING_WIDTH;
  if (isDotted) pen.setLineDash([radius * 0.22, radius * 0.18]);
  pen.beginPath();
  pen.arc(0, 0, radius * (1 + RING_WIDTH / 2), 0, Math.PI * 2);
  pen.stroke();
  const hat = hasHat ? pictureAt(HAT) : null;
  if (hat) {
    pen.drawImage(hat, -radius * 1.25, -radius * 2.35, radius * 2.7, radius * 2.7);
  }
  pen.restore();
}
