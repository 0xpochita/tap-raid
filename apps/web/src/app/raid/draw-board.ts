import type { RaidSession } from "@/application/raid-session";
import { PLAYER } from "@/application/raid-session";
import {
  COLUMN_SECONDS,
  ROWS,
  feeAt,
  isArmoured,
  minimumTokens,
  rowTopValue,
  valueAt,
} from "@/domain/curve";
import type { Tap } from "@/domain/raid";
import { drawAvatar, pictureAt } from "./avatars";
import { palette } from "./palette";

type Pen = CanvasRenderingContext2D;

export type Cell = { row: number; column: number };

export type View = {
  width: number;
  height: number;
  camera: number;
  isStill: boolean;
  pointer: { x: number; y: number } | null;
  target: Cell | null;
};

const WIDE = 640;
const AXIS_WIDTH = 52;
const TOP_INSET = 130;
const BOTTOM_INSET = 130;
const DROP_SECONDS = 0.2;
const PRESS_SECONDS = 0.14;
const OUTCOME_SECONDS = 1.2;
const SHAKE_SECONDS = 0.5;
const TICK = 10;
const CONTROLS_HEIGHT = 80;
const SNOWFLAKES = 70;
const SNOW_BUMPS = 6;
const SANTA_SIZE = 34;
const CIRCLE = Math.PI * 2;

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value));

function measure({ width, height }: View) {
  const isWide = width >= WIDE;
  return {
    isWide,
    cellWidth: isWide ? 88 : (width - AXIS_WIDTH) / 5,
    cellHeight: isWide ? clamp(height / 9, 64, 84) : 62,
    nowX: width * (isWide ? 0.38 : 0.24),
  };
}

export function followPrice(view: View, position: number, seconds: number) {
  const { cellHeight } = measure(view);
  const lowest = (view.height / 2 - BOTTOM_INSET) / cellHeight;
  const highest = ROWS - (view.height / 2 - TOP_INSET) / cellHeight;
  const goal = clamp(position, Math.min(lowest, highest), Math.max(lowest, highest));
  const speed = view.isStill ? 1 : 1 - Math.exp(-3 * seconds);
  view.camera += (goal - view.camera) * speed;
}

export function cellAt(view: View, elapsed: number, x: number, y: number) {
  const { cellWidth, cellHeight, nowX } = measure(view);
  const column = Math.floor(elapsed / COLUMN_SECONDS + (x - nowX) / cellWidth);
  const row = Math.floor(view.camera + (view.height / 2 - y) / cellHeight);
  return row >= 0 && row < ROWS && column >= 0 ? { row, column } : null;
}

export const formatTokens = (tokens: number) => `${(tokens / 1e6).toFixed(2)}M`;

export function drawBoard(pen: Pen, view: View, session: RaidSession) {
  const { raid } = session;
  const { width, height } = view;
  const { isWide, cellWidth, cellHeight, nowX } = measure(view);
  const left = (column: number) =>
    nowX + (column - raid.elapsed / COLUMN_SECONDS) * cellWidth;
  const bottom = (row: number) => height / 2 - (row - view.camera) * cellHeight;
  const firstColumn = Math.max(0, Math.floor(raid.column - nowX / cellWidth));
  const lastColumn = raid.column + Math.ceil((width - nowX) / cellWidth);
  const reach = height / 2 / cellHeight;
  const lowestRow = Math.max(0, Math.floor(view.camera - reach));
  const highestRow = Math.min(ROWS - 1, Math.floor(view.camera + reach));
  const boardRight = width - AXIS_WIDTH;
  const family = getComputedStyle(pen.canvas).fontFamily;
  const radius = isWide ? 11 : 9;

  const write = (
    text: string,
    x: number,
    y: number,
    { size = 14, weight = 500, color = palette.ink, align = "left" as CanvasTextAlign } = {},
  ) => {
    pen.font = `${weight} ${size}px ${family}`;
    pen.fillStyle = color;
    pen.textAlign = align;
    pen.fillText(text, x, y);
  };

  const drawLine = (color: string, opacity: number, points: number[]) => {
    const [fromX, fromY, toX, toY] = points;
    pen.globalAlpha = opacity;
    pen.strokeStyle = color;
    pen.lineWidth = 1.5;
    pen.beginPath();
    pen.moveTo(fromX, fromY);
    pen.lineTo(toX, toY);
    pen.stroke();
    pen.globalAlpha = 1;
  };

  const lineColor = (line: number) => {
    const isIce = [line - 1, line].some(
      (row) => row >= raid.row && row < ROWS && isArmoured(row),
    );
    return isIce ? palette.frost : palette.line;
  };

  const drawSnow = () => {
    if (view.isStill) return;
    pen.fillStyle = palette.flake;
    for (let flake = 0; flake < SNOWFLAKES; flake++) {
      const size = 1.5 + (flake % 4) * 0.7;
      const drift = Math.sin(raid.elapsed * 0.6 + flake) * 16;
      const fall = ((flake * 311) % 991) / 991 + raid.elapsed * 0.014 * size;
      pen.beginPath();
      pen.arc((((flake * 173) % 997) / 997) * width + drift, (fall % 1) * height, size, 0, CIRCLE);
      pen.fill();
    }
  };

  const drawGrid = () => {
    const now = left(raid.column);
    const [top, base] = [bottom(ROWS), bottom(0)];
    for (let row = lowestRow; row <= highestRow; row++) {
      if (!isArmoured(row) || row < raid.row) continue;
      pen.fillStyle = palette.drift;
      pen.fillRect(0, bottom(row + 1), boardRight, cellHeight);
      if (isWide) {
        write("Ice armour", 20, bottom(row) - 12, { size: 12, color: palette.muted });
      }
    }
    for (let line = lowestRow; line <= highestRow + 1; line++) {
      const y = bottom(line);
      drawLine(lineColor(line), 0.35, [0, y, now, y]);
      drawLine(lineColor(line), 0.75, [now, y, boardRight, y]);
    }
    for (let column = firstColumn; column <= lastColumn; column++) {
      const isPast = column < raid.column;
      const x = left(column);
      drawLine(palette.line, isPast ? 0.35 : 0.75, [x, top, x, base]);
      pen.globalAlpha = isPast ? 0.5 : 1;
      for (let line = lowestRow; line <= highestRow + 1; line++) {
        pen.fillStyle = isPast ? palette.line : palette.red;
        pen.beginPath();
        pen.arc(x, bottom(line), 2, 0, CIRCLE);
        pen.fill();
      }
      pen.globalAlpha = 1;
    }
  };

  const drawFrame = ({ row, column }: Cell, color: string) => {
    const [x, y] = [left(column), bottom(row + 1)];
    const [right, base] = [x + cellWidth, y + cellHeight];
    drawLine(color, 1, [x - TICK, y, right + TICK, y]);
    drawLine(color, 1, [x - TICK, base, right + TICK, base]);
    drawLine(color, 1, [x, y - TICK, x, base + TICK]);
    drawLine(color, 1, [right, y - TICK, right, base + TICK]);
  };

  const drawValue = (row: number, column: number, isSolid: boolean) => {
    const isBroken = row < raid.row;
    const color = isSolid ? palette.panel : palette.ink;
    pen.globalAlpha = isSolid
      ? 1
      : isBroken
        ? 0.4
        : clamp(1 - (row - raid.row) * 0.08, 0.65, 1);
    write(
      formatTokens(minimumTokens(row, feeAt(column))),
      left(column) + cellWidth - 9,
      bottom(row) - 11,
      { size: isWide ? 15 : 14, weight: isSolid ? 700 : 500, color, align: "right" },
    );
    pen.globalAlpha = 1;
  };

  const drawSnowCap = (x: number, y: number, capWidth: number) => {
    const bump = capWidth / SNOW_BUMPS;
    pen.fillStyle = palette.drift;
    pen.beginPath();
    pen.roundRect(x, y - 1, capWidth, 6, 3);
    for (let index = 0; index < SNOW_BUMPS; index++) {
      const depth = bump * (index % 2 === 0 ? 0.5 : 0.38);
      pen.moveTo(x + bump * (index + 0.5) + depth, y + 4);
      pen.arc(x + bump * (index + 0.5), y + 4, depth, 0, CIRCLE);
    }
    pen.fill();
  };

  const drawOwnTile = (own: Tap[], others: number) => {
    const { row, column } = own[0];
    const newest = own[own.length - 1];
    const isPressed = raid.elapsed - newest.placedAt < PRESS_SECONDS;
    const inset = isPressed && !view.isStill ? 6 : 3;
    const [x, y] = [left(column), bottom(row + 1)];
    pen.fillStyle = palette.red;
    pen.beginPath();
    pen.roundRect(x + inset, y + inset, cellWidth - inset * 2, cellHeight - inset * 2, 9);
    pen.fill();
    drawSnowCap(x + inset, y + inset, cellWidth - inset * 2);
    write(`$${own.length}`, x + 11, y + 32, {
      size: isWide ? 19 : 16, weight: 700, color: palette.panel,
    });
    drawAvatar(pen, session.avatarOf(PLAYER), {
      x: x + cellWidth - radius - 11,
      y: y + radius + 16,
      radius,
      ring: palette.panel,
      hasHat: true,
    });
    if (others > 0 && isWide) {
      write(`+${others}`, x + 11, y + cellHeight - 11, {
        size: 11, weight: 600, color: palette.panel,
      });
    }
  };

  const drawCrowd = (taps: Tap[]) => {
    const { row, column } = taps[0];
    const shown = taps.slice(0, isWide ? 3 : 2);
    const y = bottom(row + 1) + (column < raid.column ? cellHeight / 2 : radius + 10);
    const spacing = radius * 1.45;
    shown.forEach((tap, index) => {
      const isWaiting = tap.status === "waiting";
      const since = raid.elapsed - (isWaiting ? tap.placedAt : tap.settledAt);
      const drop = view.isStill ? 1 : clamp(since / DROP_SECONDS, 0, 1);
      drawAvatar(pen, session.avatarOf(tap.trader), {
        x: left(column) + radius + 8 + index * spacing,
        y: y - (1 - drop) * 10,
        radius,
        ring: palette.snow,
        opacity: (isWaiting ? 0.55 : 1) * drop,
      });
    });
    const x = left(column) + radius * 2 + 13 + (shown.length - 1) * spacing;
    const hidden = taps.length - shown.length;
    if (hidden > 0) {
      write(`+${hidden}`, x, y, { size: 11, weight: 600 });
    }
    write("BOT", x, y + (hidden > 0 ? 10 : 4), { size: 8, weight: 600, color: palette.muted });
  };

  const drawBox = (row: number, column: number) => {
    const taps = (boxes.get(column * ROWS + row) ?? []).filter(
      (tap) => tap.status !== "missed",
    );
    const own = taps.filter((tap) => tap.trader === PLAYER);
    if (own.length > 0) drawOwnTile(own, taps.length - own.length);
    else if (taps.length > 0) drawCrowd(taps);
    if (column >= raid.column || own.length > 0) drawValue(row, column, own.length > 0);
  };

  const drawTrail = () => {
    pen.strokeStyle = palette.red;
    pen.lineWidth = 2;
    pen.lineJoin = "round";
    pen.beginPath();
    for (const { time, position } of raid.trail) {
      const x = left(time / COLUMN_SECONDS);
      if (x > -cellWidth) pen.lineTo(x, bottom(position));
    }
    pen.lineTo(nowX, bottom(raid.position));
    pen.stroke();
  };

  const drawPrice = () => {
    const santa = pictureAt("/santa.svg");
    const y = bottom(raid.position);
    if (santa) {
      const corner = SANTA_SIZE / 2;
      pen.drawImage(santa, nowX - corner, y - corner, SANTA_SIZE, SANTA_SIZE);
      return;
    }
    pen.fillStyle = palette.ink;
    pen.beginPath();
    pen.arc(nowX, y, 6, 0, CIRCLE);
    pen.fill();
  };

  const drawOutcome = (tap: Tap) => {
    const since = raid.elapsed - tap.settledAt;
    if (since < 0 || since > OUTCOME_SECONDS) return;
    const isMiss = tap.status === "missed";
    const progress = since / OUTCOME_SECONDS;
    const x = isMiss ? left(tap.column) + cellWidth / 2 : nowX;
    const y = bottom(tap.row + 1) - 8 - (view.isStill ? 0 : progress * 30);
    pen.globalAlpha = 1 - progress ** 3;
    write(isMiss ? "Money safe" : `+${formatTokens(tap.tokens)}`, x, y, {
      size: 15, weight: 700, align: "center",
    });
    pen.globalAlpha = 1;
  };

  const drawAxis = () => {
    pen.fillStyle = palette.snow;
    pen.fillRect(boardRight, 0, AXIS_WIDTH, height);
    for (let row = lowestRow; row <= highestRow; row++) {
      const labelY = bottom(row + 1) + 4;
      if (labelY < CONTROLS_HEIGHT) continue;
      write(`$${Math.round(rowTopValue(row))}`, width - 8, labelY, {
        size: 11, color: palette.muted, align: "right",
      });
    }
    const y = bottom(raid.position);
    pen.fillStyle = palette.red;
    pen.beginPath();
    pen.roundRect(boardRight, y - 10, AXIS_WIDTH - 4, 20, 10);
    pen.fill();
    write(`$${Math.round(valueAt(raid.raised))}`, boardRight + AXIS_WIDTH / 2 - 2, y + 4, {
      size: 11, weight: 700, color: palette.panel, align: "center",
    });
  };

  const boxes = Map.groupBy(
    raid.taps.filter((tap) => tap.column >= firstColumn && tap.column <= lastColumn),
    (tap) => tap.column * ROWS + tap.row,
  );

  pen.fillStyle = palette.snow;
  pen.fillRect(0, 0, width, height);
  drawSnow();
  pen.save();
  const shake = 1 - (raid.elapsed - raid.lastArmourBreakAt) / SHAKE_SECONDS;
  if (shake > 0 && !view.isStill && !raid.isDefeated) {
    pen.translate(
      Math.sin(raid.elapsed * 70) * 5 * shake,
      Math.cos(raid.elapsed * 55) * 3 * shake,
    );
  }
  drawGrid();
  if (!raid.isDefeated) {
    pen.globalAlpha = 0.16;
    pen.fillStyle = palette.red;
    pen.fillRect(left(raid.column), bottom(raid.row + 1), cellWidth, cellHeight);
    pen.globalAlpha = 1;
    drawFrame(raid, palette.red);
  }
  if (view.target && view.target.column >= raid.column) {
    drawFrame(view.target, palette.ink);
  }
  drawTrail();
  for (let column = firstColumn; column <= lastColumn; column++) {
    for (let row = lowestRow; row <= highestRow; row++) drawBox(row, column);
  }
  drawPrice();
  for (const tap of raid.taps) if (tap.trader === PLAYER) drawOutcome(tap);
  pen.restore();
  drawAxis();
}
