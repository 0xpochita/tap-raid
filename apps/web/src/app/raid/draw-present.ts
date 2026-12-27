import { seededRandom } from "../snow/seeded-random";
import { pictureAt } from "./avatars";
import { palette } from "./palette";

type Pen = CanvasRenderingContext2D;
type Random = () => number;

type Present = {
  x: number;
  top: number;
  width: number;
  age: number;
  seed: number;
  isOwn: boolean;
};

type GiftTag = {
  text: string;
  coin: HTMLImageElement | null;
  x: number;
  y: number;
  size: number;
  age: number;
  lasts: number;
  isStill: boolean;
  family: string;
  color?: string;
};

export const BURST_SECONDS = 1.4;

const CIRCLE = Math.PI * 2;
const POP_SECONDS = 0.3;
const POP_OVERSHOOT = 2.4;
const LEAVE_SECONDS = 0.2;
const PUFF_SECONDS = 0.55;
const PUFF_CLOUDS = 11;
const CAP_SECONDS = 0.9;
const CAP_END = 80;
const GRAVITY = 520;
const OWN_TREATS = 20;
const CROWD_TREATS = 4;
const FAN = Math.PI * 0.82;
const TAG_STRING = 12;

const easeOut = (progress: number) => 1 - (1 - progress) ** 3;

export function squashAt(age: number) {
  if (age < 0 || age > POP_SECONDS) return 0;
  return Math.sin((age / POP_SECONDS) * CIRCLE) * (1 - age / POP_SECONDS);
}

export const hopAt = (age: number) =>
  age < 0 || age > BURST_SECONDS / 2 ? 0 : Math.sin((age / BURST_SECONDS) * CIRCLE);

function outline(pen: Pen, color = palette.panel, width = 3) {
  pen.strokeStyle = color;
  pen.lineWidth = width;
  pen.stroke();
}

function drawCane(pen: Pen, size: number) {
  const bend = size * 0.42;
  pen.beginPath();
  pen.moveTo(bend / 2, size);
  pen.lineTo(bend / 2, -size * 0.4);
  pen.arc(-bend / 2, -size * 0.4, bend, 0, Math.PI, true);
  outline(pen, palette.red, size * 0.52);
  outline(pen, palette.panel, size * 0.36);
  pen.save();
  pen.lineCap = "butt";
  pen.setLineDash([size * 0.26, size * 0.26]);
  outline(pen, palette.red, size * 0.36);
  pen.restore();
}

function drawBauble(pen: Pen, size: number) {
  pen.fillStyle = palette.ink;
  pen.fillRect(-size * 0.2, -size * 1.02, size * 0.4, size * 0.4);
  pen.beginPath();
  pen.arc(0, 0, size * 0.72, 0, CIRCLE);
  outline(pen);
  pen.fillStyle = palette.red;
  pen.fill();
  pen.save();
  pen.clip();
  pen.fillStyle = palette.panel;
  pen.fillRect(-size, -size * 0.14, size * 2, size * 0.28);
  pen.restore();
}

function drawTreeStar(pen: Pen, size: number) {
  pen.beginPath();
  for (let corner = 0; corner < 10; corner++) {
    const reach = corner % 2 === 0 ? size : size * 0.46;
    const angle = (corner / 10) * CIRCLE - Math.PI / 2;
    pen.lineTo(Math.cos(angle) * reach, Math.sin(angle) * reach);
  }
  pen.closePath();
  outline(pen, palette.red, 4);
  pen.fillStyle = palette.panel;
  pen.fill();
}

function drawParcel(pen: Pen, size: number) {
  const half = size * 0.72;
  pen.beginPath();
  pen.roundRect(-half, -half, half * 2, half * 2, 2);
  outline(pen);
  pen.fillStyle = palette.red;
  pen.fill();
  pen.fillStyle = palette.panel;
  pen.fillRect(-size * 0.13, -half, size * 0.26, half * 2);
  pen.fillRect(-half, -size * 0.13, half * 2, size * 0.26);
}

function drawFlake(pen: Pen, size: number) {
  pen.beginPath();
  for (let arm = 0; arm < 6; arm++) {
    const angle = (arm / 6) * CIRCLE;
    const [x, y] = [Math.cos(angle) * size, Math.sin(angle) * size];
    pen.moveTo(0, 0);
    pen.lineTo(x, y);
    for (const side of [-0.7, 0.7]) {
      pen.moveTo(x * 0.55, y * 0.55);
      pen.lineTo(
        x * 0.55 + Math.cos(angle + side) * size * 0.34,
        y * 0.55 + Math.sin(angle + side) * size * 0.34,
      );
    }
  }
  outline(pen, palette.muted, 3.5);
  outline(pen, palette.panel, 1.75);
}

const treats = [drawCane, drawFlake, drawBauble, drawTreeStar, drawFlake, drawParcel];

function drawTreats(pen: Pen, { width, age, isOwn }: Present, random: Random) {
  const count = isOwn ? OWN_TREATS : CROWD_TREATS;
  for (let treat = 0; treat < count; treat++) {
    const angle = -Math.PI / 2 + ((treat + random()) / count - 0.5) * FAN;
    const speed = (isOwn ? 230 : 110) + random() * (isOwn ? 200 : 60);
    const size = isOwn ? 10 + random() * 5 : 5;
    const spin = (random() - 0.5) * 9;
    const lasts = BURST_SECONDS * (0.7 + random() * 0.3);
    const shape = isOwn ? treats[treat % treats.length] : drawFlake;
    const share = age / lasts;
    if (share >= 1) continue;
    const scale = Math.min(1, share * 8) * Math.min(1, (1 - share) * 4);
    pen.save();
    pen.translate(
      (random() - 0.5) * width * 0.4 + Math.cos(angle) * speed * age,
      Math.sin(angle) * speed * age + (GRAVITY * age ** 2) / 2,
    );
    pen.rotate(spin * age);
    pen.scale(scale, scale);
    shape(pen, size);
    pen.restore();
  }
}

function drawPuff(pen: Pen, { width, age, isOwn }: Present, random: Random) {
  const progress = age / PUFF_SECONDS;
  if (progress >= 1) return;
  const reach = width * (isOwn ? 0.72 : 0.34);
  const clouds = Array.from({ length: PUFF_CLOUDS }, (_, cloud) => {
    const angle = Math.PI + ((cloud + random()) / PUFF_CLOUDS) * Math.PI;
    const distance = reach * (0.35 + random() * 0.65) * easeOut(progress);
    return {
      x: Math.cos(angle) * distance,
      y: Math.sin(angle) * distance * 0.75,
      radius: reach * (0.2 + random() * 0.16) * (1 - progress ** 2),
    };
  });
  for (const [color, rim] of [[palette.frost, 1.5], [palette.panel, 0]] as const) {
    pen.fillStyle = color;
    for (const { x, y, radius } of clouds) {
      pen.beginPath();
      pen.arc(x, y, radius + rim, 0, CIRCLE);
      pen.fill();
    }
  }
}

function drawFlyingCap(pen: Pen, { width, age }: Present) {
  const cap = pictureAt("/snow-cap.webp");
  if (!cap || age > CAP_SECONDS) return;
  const { naturalWidth, naturalHeight } = cap;
  const half = width / 2;
  const height = half * 0.55;
  const scale = Math.min(1, (1 - age / CAP_SECONDS) * 3);
  for (const side of [-1, 1]) {
    pen.save();
    pen.translate(
      side * (half / 2 + 95 * age),
      -230 * age + (GRAVITY * age ** 2) / 2,
    );
    pen.rotate(side * age * 1.6);
    pen.scale(scale, scale);
    const from = side < 0 ? 0 : naturalWidth - CAP_END;
    pen.drawImage(cap, from, 0, CAP_END, naturalHeight, -half / 2, -height / 2, half, height);
    pen.restore();
  }
}

export function drawPresentBurst(pen: Pen, present: Present) {
  if (present.age < 0 || present.age >= BURST_SECONDS) return;
  const random = seededRandom(present.seed);
  pen.save();
  pen.translate(present.x, present.top);
  pen.lineJoin = "round";
  pen.lineCap = "round";
  drawPuff(pen, present, random);
  if (present.isOwn) drawFlyingCap(pen, present);
  drawTreats(pen, present, random);
  pen.restore();
}

function popScale(age: number, lasts: number) {
  const entry = 1 - Math.min(1, age / POP_SECONDS);
  const exit = Math.max(0, 1 - (lasts - age) / LEAVE_SECONDS);
  return (1 - entry ** 2 * ((POP_OVERSHOOT + 1) * entry - POP_OVERSHOOT)) * (1 - exit ** 2);
}

export function drawGiftTag(pen: Pen, tag: GiftTag) {
  const { text, coin, x, y, size, age, lasts, isStill, family, color = palette.red } = tag;
  const scale = isStill ? 1 : popScale(age, lasts);
  const swing = isStill ? 0 : Math.sin(age * 9) * 0.2 * Math.exp(-age * 1.4);
  pen.save();
  pen.translate(x, y);
  pen.rotate(swing);
  pen.scale(scale, scale);
  pen.font = `500 ${size}px ${family}`;
  pen.textAlign = "center";
  pen.lineJoin = "round";
  const coinSize = coin ? size * 1.05 : 0;
  const coinRoom = coin ? coinSize + size * 0.25 : 0;
  const textWidth = pen.measureText(text).width;
  const half = (textWidth + coinRoom) / 2 + size * 0.6;
  const height = size * 2.05;
  const corner = size * 0.55;

  pen.beginPath();
  pen.moveTo(0, TAG_STRING + size * 0.4);
  pen.lineTo(0, 0);
  outline(pen, color, 2);
  for (const side of [-1, 1]) {
    pen.beginPath();
    pen.ellipse(side * 7, -2, 7, 4, side * 0.45, 0, CIRCLE);
    pen.fillStyle = color;
    pen.fill();
  }

  pen.beginPath();
  pen.moveTo(-half + corner, TAG_STRING);
  pen.lineTo(half - corner, TAG_STRING);
  pen.lineTo(half, TAG_STRING + corner);
  pen.lineTo(half, TAG_STRING + height);
  pen.lineTo(-half, TAG_STRING + height);
  pen.lineTo(-half, TAG_STRING + corner);
  pen.closePath();
  outline(pen, color, 4);
  pen.fillStyle = palette.panel;
  pen.fill();
  pen.beginPath();
  pen.arc(0, TAG_STRING + size * 0.38, 3, 0, CIRCLE);
  pen.fillStyle = color;
  pen.fill();
  const base = TAG_STRING + height - size * 0.45;
  pen.fillText(text, coinRoom / 2, base);
  if (coin) {
    pen.drawImage(coin, -(textWidth + coinRoom) / 2, base - coinSize * 0.86, coinSize, coinSize);
  }
  pen.restore();
}
