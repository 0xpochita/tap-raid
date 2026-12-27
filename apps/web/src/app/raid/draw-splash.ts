import { seededRandom } from "../snow/seeded-random";
import { palette } from "./palette";

type Pen = CanvasRenderingContext2D;

type Splash = {
  x: number;
  y: number;
  size: number;
  age: number;
  seed: number;
  isOwn: boolean;
};

export const SPLASH_SECONDS = 0.9;

const CIRCLE = Math.PI * 2;
const RING_POINTS = 40;
const SPIKES = 9;
const CANES = 7;
const OWN_BITS = 18;
const CROWD_BITS = 6;
const FALL = 0.45;
const FADE_FROM = 0.55;

const POP_SECONDS = 0.28;
const POP_OVERSHOOT = 2.4;
const LEAVE_SECONDS = 0.2;

const easeOut = (progress: number) => 1 - (1 - progress) ** 3;

function strokeTwice(pen: Pen, back: string, backWidth: number, front: string, frontWidth: number) {
  pen.strokeStyle = back;
  pen.lineWidth = backWidth;
  pen.stroke();
  pen.strokeStyle = front;
  pen.lineWidth = frontWidth;
  pen.stroke();
}

function drawSnowRing(pen: Pen, size: number, progress: number, random: () => number) {
  const phases = [random(), random(), random()].map((share) => share * CIRCLE);
  const reach = size * (0.2 + 0.72 * easeOut(progress));
  const thickness = size * 0.34 * (1 - progress);
  pen.beginPath();
  for (let point = 0; point < RING_POINTS; point++) {
    const angle = (point / RING_POINTS) * CIRCLE;
    const wobble =
      Math.sin(angle * 3 + phases[0]) * 0.09 +
      Math.sin(angle * 5 + phases[1]) * 0.07 +
      Math.sin(angle * 8 + phases[2]) * 0.04;
    const radius = reach * (1 + wobble);
    pen.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
  }
  pen.closePath();
  strokeTwice(pen, palette.frost, thickness + 2.5, palette.panel, thickness);
}

function drawStar(pen: Pen, size: number, progress: number, random: () => number) {
  const reach = size * 1.05 * easeOut(progress);
  const turn = random() * CIRCLE;
  pen.beginPath();
  for (let corner = 0; corner < SPIKES * 2; corner++) {
    const isTip = corner % 2 === 0;
    const radius = reach * (isTip ? 0.72 + random() * 0.4 : 0.34);
    const angle = turn + (corner / (SPIKES * 2)) * CIRCLE;
    pen.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
  }
  pen.closePath();
  strokeTwice(pen, palette.panel, 6, palette.red, 2.5);
}

function drawCanes(pen: Pen, size: number, progress: number, random: () => number) {
  const out = easeOut(progress);
  for (let cane = 0; cane < CANES; cane++) {
    const angle = ((cane + random() * 0.6) / CANES) * CIRCLE;
    const from = size * (0.35 + 0.8 * out);
    const to = from + size * 0.32 * (1 - progress);
    pen.beginPath();
    pen.moveTo(Math.cos(angle) * from, Math.sin(angle) * from);
    pen.lineTo(Math.cos(angle) * to, Math.sin(angle) * to);
    pen.strokeStyle = palette.panel;
    pen.lineWidth = 6;
    pen.stroke();
    pen.setLineDash([4, 4]);
    pen.lineCap = "butt";
    pen.strokeStyle = palette.red;
    pen.lineWidth = 4;
    pen.stroke();
    pen.setLineDash([]);
    pen.lineCap = "round";
  }
}

function drawFlake(pen: Pen, radius: number) {
  pen.beginPath();
  for (let arm = 0; arm < 3; arm++) {
    const angle = (arm / 3) * Math.PI;
    pen.moveTo(-Math.cos(angle) * radius, -Math.sin(angle) * radius);
    pen.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
  }
  strokeTwice(pen, palette.muted, 3.5, palette.panel, 1.75);
}

function drawTwinkle(pen: Pen, radius: number) {
  pen.beginPath();
  for (let corner = 0; corner < 8; corner++) {
    const reach = corner % 2 === 0 ? radius * 1.25 : radius * 0.4;
    const angle = (corner / 8) * CIRCLE;
    pen.lineTo(Math.cos(angle) * reach, Math.sin(angle) * reach);
  }
  pen.closePath();
  pen.strokeStyle = palette.panel;
  pen.lineWidth = 2;
  pen.stroke();
  pen.fillStyle = palette.red;
  pen.fill();
}

function drawBauble(pen: Pen, radius: number) {
  pen.fillStyle = palette.ink;
  pen.fillRect(-radius * 0.3, -radius * 1.15, radius * 0.6, radius * 0.5);
  pen.beginPath();
  pen.arc(0, 0, radius * 0.8, 0, CIRCLE);
  pen.strokeStyle = palette.panel;
  pen.lineWidth = 2;
  pen.stroke();
  pen.fillStyle = palette.red;
  pen.fill();
}

const ownBits = [drawFlake, drawTwinkle, drawFlake, drawBauble];
const crowdBits = [drawFlake];

function drawBits(pen: Pen, { size, isOwn }: Splash, progress: number, random: () => number) {
  const count = isOwn ? OWN_BITS : CROWD_BITS;
  const shapes = isOwn ? ownBits : crowdBits;
  for (let bit = 0; bit < count; bit++) {
    const angle = ((bit + random()) / count) * CIRCLE;
    const reach = size * (0.7 + random() * 0.9) * easeOut(progress);
    const radius = (isOwn ? 4 : 3) + random() * 3;
    const spin = (random() - 0.5) * 5;
    pen.save();
    pen.translate(
      Math.cos(angle) * reach,
      Math.sin(angle) * reach + size * FALL * progress ** 2,
    );
    pen.rotate(spin * progress);
    shapes[bit % shapes.length](pen, radius);
    pen.restore();
  }
}

export function drawSplash(pen: Pen, splash: Splash) {
  const progress = splash.age / SPLASH_SECONDS;
  if (progress < 0 || progress >= 1) return;
  const random = seededRandom(splash.seed);
  pen.save();
  pen.translate(splash.x, splash.y);
  pen.lineJoin = "round";
  pen.lineCap = "round";
  pen.globalAlpha = Math.min(1, (1 - progress) / (1 - FADE_FROM));
  drawSnowRing(pen, splash.size, progress, random);
  if (splash.isOwn) {
    drawCanes(pen, splash.size, progress, random);
    drawStar(pen, splash.size, progress, random);
  }
  drawBits(pen, splash, progress, random);
  pen.restore();
}

type Winnings = {
  text: string;
  x: number;
  y: number;
  size: number;
  age: number;
  lasts: number;
  isStill: boolean;
  family: string;
};

function popScale(age: number, lasts: number) {
  const entry = 1 - Math.min(1, age / POP_SECONDS);
  const exit = Math.max(0, 1 - (lasts - age) / LEAVE_SECONDS);
  return (1 - entry ** 2 * ((POP_OVERSHOOT + 1) * entry - POP_OVERSHOOT)) * (1 - exit ** 2);
}

export function drawWinnings(pen: Pen, winnings: Winnings) {
  const { text, x, y, size, age, lasts, isStill, family } = winnings;
  const scale = isStill ? 1 : popScale(age, lasts);
  pen.save();
  pen.translate(x, y);
  pen.scale(scale, scale);
  pen.font = `700 ${size}px ${family}`;
  pen.textAlign = "center";
  pen.lineJoin = "round";
  for (const [color, width] of [[palette.red, size * 0.5], [palette.panel, size * 0.36]] as const) {
    pen.strokeStyle = color;
    pen.lineWidth = width;
    pen.strokeText(text, 0, 0);
  }
  pen.fillStyle = palette.red;
  pen.fillText(text, 0, 0);
  pen.restore();
}
