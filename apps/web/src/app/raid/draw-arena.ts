import { formatGain, formatShare } from "@/application/format-money";
import type { BoardScene } from "@/application/raid-board";
import { drawAvatar } from "./avatars";
import { palette } from "./palette";

type Pen = CanvasRenderingContext2D;

export type ArenaScene = {
  pen: Pen;
  session: BoardScene;
  family: string;
  nowX: number;
  boardRight: number;
  cellHeight: number;
  isStill: boolean;
  bottom: (row: number) => number;
  labelTop: number;
  labelEnd: number;
};

const RIVAL_SECONDS = 3.5;
const RIVALS_SHOWN = 3;
const RIVAL_FACE = 13;
const PILL_HEIGHT = 32;
const PILL_GAP = 6;
const SLIDE_SECONDS = 0.2;

function drawPill(pen: Pen, x: number, y: number, width: number, border: string) {
  pen.beginPath();
  pen.roundRect(x, y, width, PILL_HEIGHT, PILL_HEIGHT / 2);
  pen.fillStyle = palette.panel;
  pen.fill();
  pen.strokeStyle = border;
  pen.lineWidth = 1.5;
  pen.stroke();
}

export function drawRowBand({ pen, bottom, boardRight, cellHeight }: ArenaScene, row: number) {
  pen.save();
  pen.globalAlpha = 0.12;
  pen.fillStyle = palette.red;
  pen.fillRect(0, bottom(row + 1), boardRight, cellHeight);
  pen.restore();
}

export function drawExitLine(scene: ArenaScene) {
  const { pen, session, family, nowX, boardRight, bottom, labelTop, labelEnd } = scene;
  const { exit } = session;
  const outcome = exit && session.saleAt(exit.row);
  if (!exit || !outcome) return;
  const y = bottom(exit.isAbove ? exit.row : exit.row + 1);
  pen.save();
  pen.lineCap = "butt";
  for (const [color, dash] of [[palette.panel, []], [palette.red, [10, 10]]] as const) {
    pen.beginPath();
    pen.moveTo(nowX, y);
    pen.lineTo(boardRight, y);
    pen.setLineDash([...dash]);
    pen.strokeStyle = color;
    pen.lineWidth = 5;
    pen.stroke();
  }
  pen.setLineDash([]);
  const text = `Auto sell: ${formatGain(outcome.gain, session.raid.curve.stakes.unit)} (${formatShare(outcome.share)})`;
  pen.font = `500 13px ${family}`;
  const width = pen.measureText(text).width + 28;
  const x = Math.max(8, boardRight - width - 10);
  const middle = Math.min(labelEnd, Math.max(labelTop + PILL_GAP + PILL_HEIGHT / 2, y));
  drawPill(pen, x, middle - PILL_HEIGHT / 2, width, palette.red);
  pen.textAlign = "left";
  pen.fillStyle = outcome.gain < 0 ? palette.ink : palette.red;
  pen.fillText(text, x + 14, middle + 4.5);
  pen.restore();
}

function describeSale(name: string, rowsDown: number) {
  if (rowsDown < 1) return `${name} sold`;
  return `${name} sold. Santa drops ${rowsDown} ${rowsDown === 1 ? "row" : "rows"}`;
}

export function drawRivalSales(scene: ArenaScene) {
  const { pen, session, family, nowX, isStill, bottom } = scene;
  const { raid } = session;
  if (raid.isDefeated) return;
  const recent = raid.sales
    .filter(({ at }) => raid.elapsed >= at && raid.elapsed - at < RIVAL_SECONDS)
    .slice(-RIVALS_SHOWN)
    .reverse();
  recent.forEach(({ trader, at, rowsDown }, index) => {
    const age = raid.elapsed - at;
    const entry = isStill ? 1 : Math.min(1, age / SLIDE_SECONDS);
    const left = Math.min(1, (RIVAL_SECONDS - age) / SLIDE_SECONDS);
    const text = describeSale(session.nameOf(trader), rowsDown);
    const x = Math.max(8, nowX - RIVAL_FACE) + (1 - entry) * 24;
    const y = bottom(raid.position) + 30 + index * (PILL_HEIGHT + PILL_GAP);
    pen.save();
    pen.globalAlpha = Math.min(entry, left);
    pen.font = `500 13px ${family}`;
    drawPill(pen, x, y, pen.measureText(text).width + RIVAL_FACE * 2 + 24, palette.ink);
    drawAvatar(pen, session.avatarOf(trader), {
      x: x + RIVAL_FACE + 4,
      y: y + PILL_HEIGHT / 2,
      radius: RIVAL_FACE - 1,
      ring: palette.line,
    });
    pen.textAlign = "left";
    pen.fillStyle = palette.ink;
    pen.fillText(text, x + RIVAL_FACE * 2 + 11, y + 20.5);
    pen.restore();
  });
}
