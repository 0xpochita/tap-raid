type Pen = CanvasRenderingContext2D;

export type StampStyle = {
  size: number;
  weight: number;
  color: string;
  align: CanvasTextAlign;
  outline: string;
  family: string;
};

const OUTLINE = 4;
const MOST_STAMPS = 900;

type Stamp = { picture: HTMLCanvasElement; width: number; baseline: number; margin: number };

const stamps = new Map<string, Stamp>();

function createStamp(text: string, style: StampStyle, density: number): Stamp | null {
  const { size, weight, color, outline, family } = style;
  const picture = document.createElement("canvas");
  const pen = picture.getContext("2d");
  if (!pen) return null;
  const font = `${weight} ${size}px ${family}`;
  pen.font = font;
  const width = pen.measureText(text).width;
  const margin = OUTLINE;
  const baseline = Math.ceil(size + margin);
  picture.width = Math.ceil((width + margin * 2) * density);
  picture.height = Math.ceil((size * 1.35 + margin * 2) * density);
  pen.scale(density, density);
  pen.font = font;
  pen.strokeStyle = outline;
  pen.lineWidth = OUTLINE;
  pen.lineJoin = "round";
  pen.strokeText(text, margin, baseline);
  pen.fillStyle = color;
  pen.fillText(text, margin, baseline);
  return { picture, width, baseline, margin };
}

function stampOf(text: string, style: StampStyle, density: number) {
  const { size, weight, color, outline, family } = style;
  const key = [text, size, weight, color, outline, density, family].join("|");
  const known = stamps.get(key);
  if (known) return known;
  const created = createStamp(text, style, density);
  if (!created) return null;
  if (stamps.size >= MOST_STAMPS) stamps.clear();
  stamps.set(key, created);
  return created;
}

const shares: Partial<Record<CanvasTextAlign, number>> = { center: 0.5, right: 1, end: 1 };

export function stampText(
  pen: Pen,
  text: string,
  x: number,
  y: number,
  style: StampStyle,
  density: number,
) {
  const stamp = stampOf(text, style, density);
  if (!stamp) return;
  const { picture, width, baseline, margin } = stamp;
  const snap = (value: number) => Math.round(value * density) / density;
  pen.drawImage(
    picture,
    snap(x - width * (shares[style.align] ?? 0) - margin),
    snap(y - baseline),
    picture.width / density,
    picture.height / density,
  );
}
