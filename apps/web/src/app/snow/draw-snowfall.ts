import { seededRandom } from "@/application/crowd";

type Pen = CanvasRenderingContext2D;

const SPRITES = 6;
const SPRITE_SIZE = 64;
const CLUMPS = 9;
const AREA_PER_FLAKE = 5000;
const MOST_FLAKES = 280;

let sprites: HTMLCanvasElement[] = [];

function softDot(pen: Pen, opacity: number, dot: number[]) {
  const [x, y, radius] = dot;
  const falloff = pen.createRadialGradient(x, y, 0, x, y, radius);
  falloff.addColorStop(0, `rgba(255, 255, 255, ${opacity})`);
  falloff.addColorStop(0.45, `rgba(255, 255, 255, ${opacity * 0.7})`);
  falloff.addColorStop(1, `rgba(255, 255, 255, 0)`);
  pen.fillStyle = falloff;
  pen.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function createSprite(seed: number) {
  const canvas = document.createElement("canvas");
  canvas.width = SPRITE_SIZE;
  canvas.height = SPRITE_SIZE;
  const pen = canvas.getContext("2d");
  if (!pen) return canvas;
  const random = seededRandom(seed);
  const middle = SPRITE_SIZE / 2;
  const clumps = Array.from({ length: CLUMPS }, () => {
    const angle = random() * Math.PI * 2;
    const reach = middle * (0.12 + random() * 0.28);
    return [
      middle + Math.cos(angle) * reach,
      middle + Math.sin(angle) * reach,
      middle * (0.3 + random() * 0.24),
    ];
  });
  softDot(pen, 0.9, [middle, middle, middle * 0.8]);
  for (const clump of clumps) softDot(pen, 0.5, clump);
  return canvas;
}

export function drawSnowfall(pen: Pen, width: number, height: number, seconds: number) {
  if (sprites.length === 0) {
    sprites = Array.from({ length: SPRITES }, (_, index) => createSprite(index + 1));
  }
  const count = Math.min(MOST_FLAKES, Math.round((width * height) / AREA_PER_FLAKE));
  const gust = Math.sin(seconds * 0.23) * 18 + Math.sin(seconds * 0.61) * 7;
  for (let index = 0; index < count; index++) {
    const nearness = ((index * 0.618) % 1) ** 2.4;
    const size = 6 + nearness * 16;
    const speed = 20 + nearness * 62;
    const start = (index * 0.7549) % 1;
    const sway = Math.sin(seconds * (0.5 + start) + index) * (5 + nearness * 14);
    const span = height + size * 2;
    const x = ((index * 0.5698) % 1) * (width + 60) - 30 + sway + gust * nearness;
    const y = ((start * span + seconds * speed) % span) - size;
    pen.save();
    pen.globalAlpha = 0.7 + nearness * 0.3;
    pen.translate(x, y);
    pen.rotate(seconds * (start - 0.5) * 0.8 + index);
    pen.drawImage(sprites[index % SPRITES], -size / 2, -size / 2, size, size);
    pen.restore();
  }
}
