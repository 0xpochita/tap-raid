import type { BoardScene } from "@/application/raid-board";
import {
  formatAmount,
  formatGain,
  formatMarketCap,
  formatMoney,
  formatMultiple,
  formatShare,
} from "@/application/format-money";
import { PLAYER } from "@/application/raid-board";
import {
  COLUMN_SECONDS,
  ROWS,
  feeAt,
  firstOpenColumn,
  isArmoured,
  secondsOpen,
} from "@/domain/curve";
import type { Tap } from "@/domain/raid";
import { drawAvatar, pictureAt } from "./avatars";
import { drawExitLine, drawRivalSales, drawRowBand } from "./draw-arena";
import type { ArenaScene } from "./draw-arena";
import { drawBoss, drawBossShadow, drawSnowballs } from "./draw-boss";
import type { BossScene } from "./draw-boss";
import { BURST_SECONDS, drawGiftTag, drawPresentBurst, hopAt, squashAt } from "./draw-present";
import { palette } from "./palette";
import { stampText } from "./text-stamp";

type Pen = CanvasRenderingContext2D;

type Point = { x: number; y: number };

export type Cell = { row: number; column: number };

export type View = {
  width: number;
  height: number;
  camera: number;
  isStill: boolean;
  pointer: { x: number; y: number } | null;
  target: Cell | null;
  controlsHeight: number;
  zoomOut: number;
  shownZoomOut: number;
  isPlaced: boolean;
};

export const createView = (camera: number, controlsHeight = 0): View => ({
  width: 0,
  height: 0,
  camera,
  isStill: false,
  pointer: null,
  target: null,
  controlsHeight,
  zoomOut: 0,
  shownZoomOut: 0,
  isPlaced: false,
});

const WIDE = 640;
const AXIS_WIDTH = 52;
const DROP_SECONDS = 0.2;
const PRESS_SECONDS = 0.14;
const OUTCOME_SECONDS = 1.5;
const SHAKE_SECONDS = 0.5;
const TICK = 10;
const QUIET_LINE = 0.35;
const CAP_END = 80;
const CAP_RATIO = 0.55;
const SANTA_SIZE = 40;
const CURVE_STEP = 9;
const CURVE_RADIUS = 46;
const HAT_REACH = 1.25;
const ROOMY = 1000;
const CARD_HEIGHT = 135;
const EDGE = 14;
const TAG_ROOM = 88;
const CHEER_SIZE = 64;
const HOP_HEIGHT = 16;
const CLOSING_SECONDS = 0.8;
const COIN_SIZE = 14;
const HINT_HEIGHT = 46;
const SALE_SECONDS = 2.6;
const GROUND_RISE = 8;
const GROUND_NOTE_ROOM = 220;
const KEEP_HIT_SECONDS = 0.35;
const VANISH_SECONDS = 0.25;
const AXIS_TITLE_LINE = 13;
const AXIS_TITLE_GAP = 26;
const HEADER_ROOM = 118;
const CARD_ROOM = 152;
const FOOTER_ROOM = 190;
const FOOTER_ROOM_NARROW = 236;
const SMALLEST_CELL = 20;
const COMPACT_CELL = 54;
const NARROWEST = 0.72;
const ZOOM_SPEED = 7;
const CIRCLE = Math.PI * 2;

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value));

const footerRoom = (width: number) => (width >= WIDE ? FOOTER_ROOM : FOOTER_ROOM_NARROW);

function measure({ width, height, shownZoomOut }: View) {
  const isWide = width >= WIDE;
  const usual = isWide ? clamp(height / 9, 64, 84) : 62;
  const headerRoom = width < ROOMY ? CARD_ROOM : HEADER_ROOM;
  const fitting = (height - headerRoom - footerRoom(width)) / ROWS;
  const smallest = clamp(fitting, SMALLEST_CELL, usual);
  return {
    isWide,
    cellWidth:
      (isWide ? 88 : (width - AXIS_WIDTH) / 5) * (1 - shownZoomOut * (1 - NARROWEST)),
    cellHeight: usual + (smallest - usual) * shownZoomOut,
    nowX: width * (isWide ? 0.38 : 0.16),
  };
}

export function followPrice(view: View, position: number, seconds: number) {
  const isInstant = view.isStill || !view.isPlaced;
  const ease = (speed: number) => (isInstant ? 1 : 1 - Math.exp(-speed * seconds));
  view.shownZoomOut += (view.zoomOut - view.shownZoomOut) * ease(ZOOM_SPEED);
  const { cellHeight } = measure(view);
  const lowest =
    view.controlsHeight > 0 ? (view.height / 2 - footerRoom(view.width)) / cellHeight : -Infinity;
  const isZooming = Math.abs(view.zoomOut - view.shownZoomOut) > 0.01;
  view.camera += (Math.max(position, lowest) - view.camera) * ease(isZooming ? ZOOM_SPEED : 3);
  view.isPlaced = true;
}

export function cellAt(view: View, elapsed: number, x: number, y: number) {
  const { cellWidth, cellHeight, nowX } = measure(view);
  const column = Math.floor(elapsed / COLUMN_SECONDS + (x - nowX) / cellWidth);
  const row = Math.floor(view.camera + (view.height / 2 - y) / cellHeight);
  return row >= 0 && row < ROWS && column >= 0 ? { row, column } : null;
}

export function formatTokens(tokens: number) {
  const millions = tokens / 1e6;
  return `${millions.toFixed(millions < 10 ? 2 : millions < 100 ? 1 : 0)}M`;
}

const sumOf = (taps: Tap[], amountOf: (tap: Tap) => number) =>
  taps.reduce((total, tap) => total + amountOf(tap), 0);

function thin(points: Point[]) {
  const kept: Point[] = [];
  points.forEach((point, index) => {
    const last = kept.at(-1);
    const next = points[index + 1];
    const isFar =
      !last ||
      (next && next.x - point.x >= CURVE_STEP) ||
      Math.abs(point.x - last.x) >= CURVE_STEP ||
      Math.abs(point.y - last.y) >= CURVE_STEP;
    if (isFar || index === points.length - 1) kept.push(point);
  });
  return kept;
}

const towards = (from: Point, to: Point) => {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const share = length > 0 ? Math.min(0.5, CURVE_RADIUS / length) : 0;
  return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
};

function traceCurve(pen: Pen, points: Point[]) {
  const corners = thin(points);
  const [start] = corners;
  if (!start) return;
  pen.moveTo(start.x, start.y);
  corners.forEach((corner, index) => {
    const before = corners[index - 1];
    const after = corners[index + 1];
    if (!before) return;
    if (!after) {
      pen.lineTo(corner.x, corner.y);
      return;
    }
    const entry = towards(corner, before);
    const exit = towards(corner, after);
    pen.lineTo(entry.x, entry.y);
    pen.quadraticCurveTo(corner.x, corner.y, exit.x, exit.y);
  });
}

export function drawBoard(pen: Pen, view: View, session: BoardScene) {
  const { raid } = session;
  const { width, height } = view;
  const { isWide, cellWidth, cellHeight, nowX } = measure(view);
  const left = (column: number) =>
    nowX + (column - raid.elapsed / COLUMN_SECONDS) * cellWidth;
  const bottom = (row: number) => height / 2 - (row - view.camera) * cellHeight;
  const firstColumn = Math.max(0, Math.floor(raid.column - nowX / cellWidth));
  const openColumn = firstOpenColumn(raid.elapsed);
  const lastColumn = raid.column + Math.ceil((width - nowX) / cellWidth);
  const reach = height / 2 / cellHeight;
  const lowestRow = Math.max(0, Math.floor(view.camera - reach));
  const highestRow = Math.min(ROWS - 1, Math.floor(view.camera + reach));
  const boardRight = width - AXIS_WIDTH;
  const isCardBelow = view.controlsHeight > 0 && width < ROOMY;
  const controlsBottom = isCardBelow ? CARD_HEIGHT : Math.max(0, view.controlsHeight - EDGE);
  const family = getComputedStyle(pen.canvas).fontFamily;
  const density = pen.canvas.width / width;
  const isCompact = cellHeight < COMPACT_CELL;
  const radius = isCompact ? 8 : isWide ? 11 : 9;

  const write = (
    text: string,
    x: number,
    y: number,
    { size = 14, weight = 500, color = palette.ink, align = "left" as CanvasTextAlign, outline = "" } = {},
  ) => {
    if (outline) {
      stampText(pen, text, x, y, { size, weight, color, align, outline, family }, density);
      return;
    }
    pen.font = `${weight} ${size}px ${family}`;
    pen.textAlign = align;
    pen.fillStyle = color;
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

  const drawGrid = () => {
    const open = left(openColumn);
    const [top, base] = [Math.max(0, bottom(ROWS)), Math.min(height, bottom(0))];
    for (let row = lowestRow; row <= highestRow; row++) {
      if (!isArmoured(row) || row < raid.row) continue;
      pen.fillStyle = palette.drift;
      pen.fillRect(0, bottom(row + 1), boardRight, cellHeight);
      if (isWide) {
        write("Ice armour", 20, bottom(row) - 12, { size: 12, color: palette.muted });
      }
    }
    for (let line = lowestRow; line <= view.camera + reach; line++) {
      const y = bottom(line);
      const isOnCurve = line <= ROWS;
      drawLine(lineColor(line), QUIET_LINE, [0, y, open, y]);
      drawLine(lineColor(line), isOnCurve ? 0.75 : QUIET_LINE, [open, y, boardRight, y]);
    }
    for (let column = firstColumn; column <= lastColumn; column++) {
      const isPast = column < openColumn;
      const x = left(column);
      drawLine(palette.line, isPast ? QUIET_LINE : 0.75, [x, top, x, base]);
      drawLine(palette.line, QUIET_LINE, [x, 0, x, top]);
      pen.globalAlpha = isPast ? 0.5 : 1;
      pen.fillStyle = isPast ? palette.line : palette.red;
      pen.beginPath();
      for (let line = Math.max(1, lowestRow); line <= highestRow + 1; line++) {
        pen.moveTo(x + 2, bottom(line));
        pen.arc(x, bottom(line), 2, 0, CIRCLE);
      }
      pen.fill();
      pen.globalAlpha = 1;
    }
  };

  const drawGround = () => {
    const top = bottom(0) - GROUND_RISE;
    const snow = pictureAt("/snow-cap.webp");
    if (!snow || top > height) return;
    const scale = isWide ? 0.5 : 0.375;
    const source = snow.naturalWidth - CAP_END * 2;
    const tile = source * scale;
    const depth = snow.naturalHeight * scale;
    const origin = Math.round(left(0) * devicePixelRatio) / devicePixelRatio;
    for (let index = Math.floor(-origin / tile); origin + index * tile < width; index++) {
      pen.save();
      pen.translate(origin + (index + 0.5) * tile, top);
      if (index % 2 !== 0) pen.scale(-1, 1);
      pen.drawImage(
        snow,
        CAP_END, 0, source, snow.naturalHeight,
        -tile / 2, 0, tile, depth,
      );
      pen.restore();
    }
    if (top + depth + GROUND_NOTE_ROOM > height && !isWide) return;
    write("Starting price. It never goes lower", isWide ? 20 : 12, top + depth + 14, {
      size: 12, color: palette.muted,
    });
  };

  const drawFrame = ({ row, column }: Cell) => {
    const [x, y] = [left(column), bottom(row + 1)];
    const [right, base] = [x + cellWidth, y + cellHeight];
    drawLine(palette.ink, 1, [x - TICK, y, right + TICK, y]);
    drawLine(palette.ink, 1, [x - TICK, base, right + TICK, base]);
    drawLine(palette.ink, 1, [x, y - TICK, x, base + TICK]);
    drawLine(palette.ink, 1, [right, y - TICK, right, base + TICK]);
  };

  const marketCapAt = (value: number) => formatMarketCap(value, session.dollarsPerSol);

  const isTarget = ({ row, column }: Cell) =>
    view.target?.row === row && view.target.column === column;

  const saleAt = (row: number) => {
    const known = sales.get(row);
    if (known !== undefined) return known;
    const outcome = session.saleAt(row);
    sales.set(row, outcome);
    return outcome;
  };

  const labelOf = (row: number, multiple: number) => {
    if (!session.isAiming) return { text: formatMultiple(multiple), isWeak: multiple < 1 };
    const outcome = saleAt(row);
    if (!outcome) return { text: "now", isWeak: true };
    return { text: formatShare(outcome.share), isWeak: outcome.gain < 0 };
  };

  const valueSize = Math.round(clamp(cellHeight * 0.4, 11, isWide ? 18 : 16));

  const drawValue = (row: number, column: number, own: Tap[]) => {
    const isSolid = own.length > 0;
    if (isSolid && isCompact) return;
    const paid = sumOf(own, (tap) => tap.spent);
    const multiple =
      paid > 0
        ? (sumOf(own, (tap) => tap.tokens) * raid.curve.finalPrice) / paid
        : raid.curve.multipleIfWon(row, feeAt(column));
    const { text, isWeak } = isSolid
      ? { text: formatMultiple(multiple), isWeak: false }
      : labelOf(row, multiple);
    const quiet = isWeak ? palette.muted : palette.ink;
    pen.globalAlpha = isSolid ? 1 : clamp(1 - Math.abs(row - raid.row) * 0.05, 0.8, 1);
    if (!isSolid) {
      pen.globalAlpha *= clamp(secondsOpen(column, raid.elapsed) / CLOSING_SECONDS, 0, 1);
      if (!isCompact) {
        write(`MC ${marketCapAt(raid.curve.rowTopValue(row))}`, left(column) + 9, bottom(row + 1) + 18, {
          size: isWide ? 11 : 10, color: palette.muted, outline: palette.panel,
        });
      }
    }
    const lift = isCompact ? (cellHeight - valueSize * 0.72) / 2 : 11;
    write(text, left(column) + cellWidth - 9, bottom(row) - lift, {
      size: valueSize,
      color: isSolid ? palette.panel : quiet,
      align: "right",
      outline: isSolid ? palette.red : palette.panel,
    });
    pen.globalAlpha = 1;
  };

  const canOpen = ({ row, column }: Cell) =>
    !raid.isDefeated &&
    column >= openColumn &&
    !raid.taps.some(
      (tap) => tap.trader === PLAYER && tap.row === row && tap.column === column && tap.status !== "missed",
    );

  const describeBuy = ({ row, column }: Cell) => {
    const { stakes } = raid.curve;
    const fee = feeAt(column);
    const worth = session.stake * raid.curve.multipleIfWon(row, fee);
    const coins = formatTokens(raid.curve.minimumTokens(row, fee) * session.stake);
    return {
      title: `${formatMoney(session.stake, stakes.unit)} becomes ${formatMoney(worth, stakes.unit)}`,
      note: `${coins} coins, if the boss falls`,
    };
  };

  const describeExit = ({ row }: Cell) => {
    const outcome = saleAt(row);
    if (!outcome) return { title: "Santa is here now", note: "Pick another row, or press Sell" };
    return {
      title: `${formatGain(outcome.gain, raid.curve.stakes.unit)} (${formatShare(outcome.share)})`,
      note: "Sell all when Santa gets here",
    };
  };

  const drawHint = (cell: Cell) => {
    const { title, note } = session.isAiming ? describeExit(cell) : describeBuy(cell);
    pen.font = `500 14px ${family}`;
    const wide = pen.measureText(title).width;
    pen.font = `500 12px ${family}`;
    const picture = pictureAt(session.picture);
    const room = picture ? COIN_SIZE + 5 : 0;
    const width = Math.max(wide, pen.measureText(note).width + room) + 28;
    const x = clamp(left(cell.column) + (cellWidth - width) / 2, 8, boardRight - width - 8);
    const above = bottom(cell.row + 1) - HINT_HEIGHT - 10;
    const y = above > controlsBottom ? above : bottom(cell.row) + 10;
    pen.beginPath();
    pen.roundRect(x, y, width, HINT_HEIGHT, 12);
    pen.fillStyle = palette.panel;
    pen.fill();
    pen.strokeStyle = palette.ink;
    pen.lineWidth = 1.5;
    pen.stroke();
    write(title, x + 14, y + 19, { size: 14 });
    if (picture) pen.drawImage(picture, x + 14, y + 25, COIN_SIZE, COIN_SIZE);
    write(note, x + 14 + room, y + 36, { size: 12, color: palette.muted });
  };

  const drawSale = () => {
    const { at, gain } = raid.ownSale;
    const age = raid.elapsed - at;
    if (age < 0 || age > SALE_SECONDS) return;
    drawGiftTag(pen, {
      text: formatGain(gain, raid.curve.stakes.unit),
      color: gain < 0 ? palette.ink : palette.red,
      coin: null,
      x: Math.max(nowX, TAG_ROOM),
      y: bottom(raid.position) - SANTA_SIZE - 54,
      size: isWide ? 22 : 18,
      age,
      lasts: SALE_SECONDS,
      isStill: view.isStill,
      family,
    });
  };

  const drawSnowCap = (x: number, y: number, capWidth: number) => {
    const cap = pictureAt("/snow-cap.webp");
    if (!cap) return;
    const half = capWidth / 2 + 3;
    const capHeight = half * CAP_RATIO;
    const { naturalWidth, naturalHeight } = cap;
    const top = y - capHeight * 0.3;
    pen.drawImage(cap, 0, 0, CAP_END, naturalHeight, x - 3, top, half, capHeight);
    pen.drawImage(
      cap,
      naturalWidth - CAP_END, 0, CAP_END, naturalHeight,
      x - 3 + half, top, half, capHeight,
    );
  };

  const drawCancelMark = (x: number, y: number) => {
    const arm = radius * 0.4;
    pen.fillStyle = palette.panel;
    pen.beginPath();
    pen.arc(x, y, radius, 0, CIRCLE);
    pen.strokeStyle = palette.red;
    pen.lineWidth = 3;
    pen.stroke();
    pen.fill();
    drawLine(palette.red, 1, [x - arm, y - arm, x + arm, y + arm]);
    drawLine(palette.red, 1, [x - arm, y + arm, x + arm, y - arm]);
  };

  const isGone = (tap: Tap) =>
    tap.status === "hit" && raid.elapsed - tap.settledAt > KEEP_HIT_SECONDS + VANISH_SECONDS;

  const vanishOf = (own: Tap[]) => {
    if (own.some((tap) => tap.status !== "hit")) return 0;
    const newest = Math.max(...own.map((tap) => tap.settledAt));
    return clamp((raid.elapsed - newest - KEEP_HIT_SECONDS) / VANISH_SECONDS, 0, 1);
  };

  const drawOwnTile = (own: Tap[], others: number) => {
    const { row, column } = own[0];
    const newest = own[own.length - 1];
    const isPressed = raid.elapsed - newest.placedAt < PRESS_SECONDS;
    const touchedAt = Math.min(...own.map((tap) => tap.touchedAt));
    const isOpen = touchedAt <= raid.elapsed;
    const squash = view.isStill ? 0 : squashAt(raid.elapsed - touchedAt) * 9;
    const shrink = (view.isStill ? 0 : vanishOf(own)) * (Math.min(cellWidth, cellHeight) / 2);
    const inset = (isPressed && !view.isStill ? 6 : 3) - squash + shrink;
    const [x, y] = [left(column), bottom(row + 1)];
    pen.fillStyle = palette.red;
    pen.beginPath();
    pen.roundRect(x + inset, y + inset, cellWidth - inset * 2, cellHeight - inset * 2, 9);
    pen.fill();
    if (shrink > 0) return;
    if (!isOpen) drawSnowCap(x + inset, y + inset, cellWidth - inset * 2);
    const staked = sumOf(own, (tap) => (tap.status === "hit" ? tap.spent : tap.amount));
    const stake = formatAmount(staked, raid.curve.stakes.unit);
    const stakeSize = isCompact ? valueSize : isWide ? 19 : 16;
    pen.font = `500 ${stakeSize}px ${family}`;
    const stakeEnd = 11 + pen.measureText(stake).width;
    const avatarX = cellWidth - radius - 11;
    const canCancel = own.some(
      (tap) => tap.status === "waiting" && tap.column > raid.column && tap.touchedAt === Infinity,
    );
    if (!isCompact && stakeEnd < avatarX - radius * HAT_REACH) {
      drawAvatar(pen, session.avatarOf(PLAYER), {
        x: x + avatarX,
        y: y + radius + 16,
        radius,
        ring: palette.panel,
        hasHat: true,
      });
    }
    if (others > 0 && isWide && !isCompact) {
      write(`+${others}`, x + 11, y + cellHeight - 11, {
        size: 11, weight: 500, color: palette.panel,
      });
    }
    labels.push(() => {
      if (canCancel && isTarget({ row, column })) drawCancelMark(x + cellWidth - 5, y + 5);
      write(stake, x + (isCompact ? 8 : 11), y + (isCompact ? (cellHeight + stakeSize * 0.72) / 2 : 32), {
        size: stakeSize, weight: 500, color: palette.panel, outline: palette.red,
      });
    });
  };

  const drawCrowd = (taps: Tap[]) => {
    const { row, column } = taps[0];
    const firstTaps = new Map<number, Tap>();
    for (const tap of taps) {
      if (!firstTaps.has(tap.trader)) firstTaps.set(tap.trader, tap);
    }
    const shown = [...firstTaps.values()]
      .sort((a, b) => Number(session.isSpotlit(b.trader)) - Number(session.isSpotlit(a.trader)))
      .slice(0, isWide ? 3 : 2);
    const y = bottom(row + 1) + cellHeight / 2;
    const spacing = radius * 1.45;
    shown.forEach((tap, index) => {
      const isWaiting = tap.status === "waiting";
      const isSpotlit = session.isSpotlit(tap.trader);
      const since = raid.elapsed - (isWaiting ? tap.placedAt : tap.settledAt);
      const drop = view.isStill ? 1 : clamp(since / DROP_SECONDS, 0, 1);
      drawAvatar(pen, session.avatarOf(tap.trader), {
        x: left(column) + radius + 8 + index * spacing,
        y: y - (1 - drop) * 10,
        radius,
        ring: isSpotlit ? palette.red : palette.snow,
        opacity: (isWaiting && !isSpotlit ? 0.55 : 1) * drop,
      });
    });
    const x = left(column) + radius * 2 + 13 + (shown.length - 1) * spacing;
    const hidden = taps.length - shown.length;
    labels.push(() => {
      if (hidden > 0) {
        write(`+${hidden}`, x, y + 4, { size: 12, weight: 500, outline: palette.panel });
      }
    });
  };

  const drawBox = (row: number, column: number) => {
    const taps = (boxes.get(column * ROWS + row) ?? []).filter(
      (tap) => tap.status !== "missed",
    );
    const own = taps.filter((tap) => tap.trader === PLAYER && !isGone(tap));
    const crowd = taps.filter((tap) => tap.trader !== PLAYER);
    if (own.length > 0) drawOwnTile(own, crowd.length);
    else if (crowd.length > 0) drawCrowd(crowd);
    const isShown = own.length > 0 && (view.isStill || vanishOf(own) === 0);
    if (column >= openColumn || isShown) {
      labels.push(() => drawValue(row, column, own));
    }
  };

  const drawTrail = () => {
    const points = raid.trail
      .map(({ time, position }) => ({ x: left(time / COLUMN_SECONDS), y: bottom(position) }))
      .filter((_, index, all) => (all[index + 1]?.x ?? nowX) > 0);
    pen.strokeStyle = palette.red;
    pen.lineWidth = 2;
    pen.lineJoin = "round";
    pen.lineCap = "round";
    pen.beginPath();
    traceCurve(pen, [...points, { x: nowX, y: bottom(raid.position) }]);
    pen.stroke();
  };

  const drawPrice = () => {
    const cheerAge = raid.elapsed - openedAt;
    const cheer = pictureAt("/mascots/santa-cheer.webp");
    const isCheering =
      cheer !== null && !view.isStill && cheerAge >= 0 && cheerAge < BURST_SECONDS;
    const santa = isCheering ? cheer : pictureAt("/mascots/santa.webp");
    const y = bottom(raid.position);
    if (santa) {
      const size = isCheering ? CHEER_SIZE : SANTA_SIZE;
      const hop = isCheering ? hopAt(cheerAge) * HOP_HEIGHT : 0;
      pen.drawImage(santa, nowX - size / 2, y - size / 2 - hop, size, size);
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
    const progress = since / OUTCOME_SECONDS;
    const x = left(tap.column) + cellWidth / 2;
    const y = bottom(tap.row + 1) - 22 - (view.isStill ? 0 : progress * 30);
    if (tap.status === "hit") {
      drawGiftTag(pen, {
        text: `Bought ${formatTokens(tap.tokens)}`,
        coin: pictureAt(session.picture),
        x: clamp(x, TAG_ROOM, boardRight - TAG_ROOM),
        y: y - 44,
        size: isWide ? 22 : 18,
        age: since,
        lasts: OUTCOME_SECONDS,
        isStill: view.isStill,
        family,
      });
      return;
    }
    pen.globalAlpha = 1 - progress ** 3;
    drawSafeBadge(x, y);
    pen.globalAlpha = 1;
  };

  const drawSafeBadge = (x: number, y: number) => {
    const text = "Money safe";
    pen.font = `500 15px ${family}`;
    const badgeWidth = pen.measureText(text).width + 24;
    pen.fillStyle = palette.ink;
    pen.strokeStyle = palette.panel;
    pen.lineWidth = 3;
    pen.beginPath();
    pen.roundRect(x - badgeWidth / 2, y - 19, badgeWidth, 28, 14);
    pen.stroke();
    pen.fill();
    write(text, x, y, { size: 15, weight: 500, color: palette.panel, align: "center" });
  };

  const drawOpening = (tap: Tap) => {
    if (view.isStill || raid.isDefeated) return;
    const isOwn = tap.trader === PLAYER;
    drawPresentBurst(pen, {
      x: left(tap.column) + cellWidth / 2,
      top: isOwn ? bottom(tap.row + 1) + 6 : bottom(tap.row) - cellHeight / 2,
      width: cellWidth,
      age: raid.elapsed - tap.touchedAt,
      seed: tap.column * ROWS + tap.row + tap.trader + 1,
      isOwn,
    });
  };

  const drawAxis = () => {
    pen.fillStyle = palette.snow;
    pen.fillRect(boardRight, 0, AXIS_WIDTH, clamp(bottom(0) - GROUND_RISE, 0, height));
    const titleTop = controlsBottom + AXIS_TITLE_GAP;
    const unit = session.dollarsPerSol === null ? "cap, SOL" : "cap";
    ["Market", unit].forEach((line, index) =>
      write(line, width - 8, titleTop + index * AXIS_TITLE_LINE, { size: 11, align: "right" }),
    );
    for (let row = lowestRow; row <= highestRow; row++) {
      const labelY = bottom(row + 1) + 4;
      if (labelY < titleTop + AXIS_TITLE_GAP + AXIS_TITLE_LINE) continue;
      write(marketCapAt(raid.curve.rowTopValue(row)), width - 8, labelY, {
        size: 11, color: palette.muted, align: "right",
      });
    }
    const y = bottom(raid.position);
    pen.fillStyle = palette.red;
    pen.beginPath();
    pen.roundRect(boardRight, y - 10, AXIS_WIDTH - 4, 20, 10);
    pen.fill();
    write(marketCapAt(raid.curve.valueAt(raid.raised)), boardRight + AXIS_WIDTH / 2 - 2, y + 4, {
      size: 11, weight: 500, color: palette.panel, align: "center",
    });
  };

  const scene: BossScene = {
    pen,
    session,
    width: boardRight,
    height,
    ceiling: isCardBelow ? CARD_HEIGHT : EDGE,
    cellHeight,
    isWide,
    isStill: view.isStill,
    family,
    left,
    bottom,
    drawSnowCap,
  };
  const labels: (() => void)[] = [];
  const sales = new Map<number, ReturnType<typeof session.saleAt>>();
  const arena: ArenaScene = {
    pen, session, family, nowX, boardRight, cellHeight, isStill: view.isStill, bottom,
    labelTop: isCardBelow ? CARD_ROOM : controlsBottom,
    labelEnd: view.controlsHeight > 0 ? height - footerRoom(width) : height,
  };
  const openedAt = raid.taps.reduce(
    (latest, tap) =>
      tap.trader === PLAYER && tap.touchedAt <= raid.elapsed
        ? Math.max(latest, tap.touchedAt)
        : latest,
    -Infinity,
  );
  const boxes = Map.groupBy(
    raid.taps.filter((tap) => tap.column >= firstColumn && tap.column <= lastColumn),
    (tap) => tap.column * ROWS + tap.row,
  );

  pen.clearRect(0, 0, width, height);
  pen.save();
  const shake = 1 - (raid.elapsed - raid.lastArmourBreakAt) / SHAKE_SECONDS;
  if (shake > 0 && !view.isStill && !raid.isDefeated) {
    pen.translate(
      Math.sin(raid.elapsed * 70) * 5 * shake,
      Math.cos(raid.elapsed * 55) * 3 * shake,
    );
  }
  drawGrid();
  drawGround();
  drawBossShadow(scene);
  drawBoss(scene);
  if (view.target && session.isAiming) drawRowBand(arena, view.target.row);
  else if (
    view.target &&
    (view.target.column < raid.column || view.target.column >= openColumn)
  ) {
    drawFrame(view.target);
  }
  drawTrail();
  for (let column = firstColumn; column <= lastColumn; column++) {
    for (let row = lowestRow; row <= highestRow; row++) drawBox(row, column);
  }
  for (const tap of raid.taps) drawOpening(tap);
  drawPrice();
  drawSnowballs(scene);
  for (const drawLabel of labels) drawLabel();
  for (const tap of raid.taps) if (tap.trader === PLAYER) drawOutcome(tap);
  drawExitLine(arena);
  drawRivalSales(arena);
  drawSale();
  if (view.target && (session.isAiming || canOpen(view.target))) drawHint(view.target);
  pen.restore();
  drawAxis();
}
