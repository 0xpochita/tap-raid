import { PLAYER } from "@/application/raid-session";
import type { BossMood, RaidControls } from "@/application/raid-session";
import { COLUMN_SECONDS, ROWS, columnAt, feeAt } from "@/domain/curve";
import type { Tap } from "@/domain/raid";
import { pictureAt } from "./avatars";
import { palette } from "./palette";

type Pen = CanvasRenderingContext2D;

export type BossScene = {
  pen: Pen;
  session: RaidControls;
  width: number;
  height: number;
  ceiling: number;
  cellHeight: number;
  isWide: boolean;
  isStill: boolean;
  family: string;
  left: (column: number) => number;
  bottom: (row: number) => number;
  drawSnowCap: (x: number, y: number, width: number) => void;
};

const SMALLEST = 90;
const LARGEST = 240;
const LARGEST_NARROW = 124;
const SHADOW_SCALE = 1.45;
const SHADOW_OPACITY = 0.11;
const SUNK = 0.1;
const REVEAL_ROWS = 1.5;
const FLIGHT_SECONDS = 0.55;
const SPLAT_SECONDS = 0.35;
const DAMAGE_SECONDS = 1;
const ARC_HEIGHT = 60;
const CROWD_FORCE = 0.35;
const TALK_EVERY = 6;
const TALK_SECONDS = 2.8;
const BLINK_EVERY = 4;
const BLINK_SECONDS = 0.15;
const CIRCLE = Math.PI * 2;
const EYES = [0.4, 0.6];
const EYE_LEVEL = 0.455;

const lines: Record<BossMood, string[]> = {
  taunting: ["These presents are mine", "Is that all you have?"],
  healing: ["That felt good"],
  cracked: ["My ice!"],
  furious: ["Not my presents!", "Stop throwing snow!", "Stay down there!"],
  defeated: [],
};

const silhouettes = new Map<string, HTMLCanvasElement>();

const pathOf = (mood: BossMood) => `/mascots/krampus-${mood}.webp`;

function silhouetteOf(mood: BossMood) {
  const path = pathOf(mood);
  const known = silhouettes.get(path);
  if (known) return known;
  const picture = pictureAt(path);
  if (!picture) return null;
  const canvas = document.createElement("canvas");
  canvas.width = picture.naturalWidth;
  canvas.height = picture.naturalHeight;
  const pen = canvas.getContext("2d");
  if (!pen) return null;
  pen.drawImage(picture, 0, 0);
  pen.globalCompositeOperation = "source-in";
  pen.fillStyle = palette.ink;
  pen.fillRect(0, 0, canvas.width, canvas.height);
  silhouettes.set(path, canvas);
  return canvas;
}

function placeBoss({ width, height, ceiling, cellHeight, isWide, bottom }: BossScene) {
  const room = height / 2 - cellHeight - ceiling;
  const size = Math.min(isWide ? LARGEST : LARGEST_NARROW, Math.max(SMALLEST, room));
  const finish = bottom(ROWS);
  const lowest = ceiling + size;
  const hiddenRows = (lowest - finish) / cellHeight;
  return {
    size,
    finish,
    x: isWide ? width * 0.6 : width - size * 0.6,
    floor: Math.max(finish, lowest),
    reveal: Math.min(1, Math.max(0, 1 - hiddenRows / REVEAL_ROWS)),
  };
}

const forceOf = (tap: Tap) => (tap.trader === PLAYER ? 1 : CROWD_FORCE);

function recentHits({ session: { raid }, isStill }: BossScene) {
  if (isStill || raid.isDefeated) return [];
  return raid.taps
    .map((tap) => ({ tap, age: raid.elapsed - tap.settledAt }))
    .filter(
      ({ tap, age }) =>
        tap.status === "hit" && age >= 0 && age < FLIGHT_SECONDS + DAMAGE_SECONDS,
    )
    .sort((first, second) => forceOf(first.tap) - forceOf(second.tap));
}

function recoilOf(scene: BossScene) {
  const strengths = recentHits(scene).map(({ tap, age }) => {
    const sinceImpact = age - FLIGHT_SECONDS;
    if (sinceImpact < 0 || sinceImpact > SPLAT_SECONDS) return 0;
    return forceOf(tap) * (1 - sinceImpact / SPLAT_SECONDS);
  });
  return Math.max(0, ...strengths);
}

export function drawBossShadow(scene: BossScene) {
  const { pen, session, width, ceiling, isStill } = scene;
  const { mood } = session.getSnapshot();
  const shadow = silhouetteOf(mood);
  if (!shadow) return;
  const { elapsed } = session.raid;
  const { x, size, finish, reveal } = placeBoss(scene);
  const shadowSize = size * SHADOW_SCALE;
  const floor = Math.max(finish, ceiling + shadowSize);
  const sway = isStill ? 0 : Math.sin(elapsed * 0.7) * 12;
  const corner = x - shadowSize / 2 + sway;
  const top = floor - shadowSize;

  pen.save();
  pen.beginPath();
  pen.rect(0, 0, width, floor + (finish - floor) * reveal);
  pen.clip();
  pen.globalAlpha = SHADOW_OPACITY;
  pen.drawImage(shadow, corner, top, shadowSize, shadowSize);
  const isBlinking = !isStill && elapsed % BLINK_EVERY < BLINK_SECONDS;
  if (!isBlinking && mood !== "defeated") {
    pen.globalAlpha = 0.5 * (1 - reveal);
    pen.fillStyle = palette.red;
    EYES.forEach((eye, side) => {
      pen.beginPath();
      pen.ellipse(
        corner + shadowSize * eye, top + shadowSize * EYE_LEVEL,
        shadowSize * 0.05, shadowSize * 0.018, side === 0 ? 0.35 : -0.35, 0, CIRCLE,
      );
      pen.fill();
    });
  }
  pen.restore();
}

function drawSpeech(scene: BossScene, mouth: number, y: number) {
  const { pen, session, family, isWide } = scene;
  const { elapsed } = session.raid;
  const { mood } = session.getSnapshot();
  const isReacting = mood === "cracked" || mood === "healing";
  if (!isReacting && elapsed % TALK_EVERY > TALK_SECONDS) return;
  const options = lines[mood];
  const text = options[Math.floor(elapsed / TALK_EVERY) % options.length];
  if (!text) return;

  pen.font = `500 14px ${family}`;
  const bubbleWidth = pen.measureText(text).width + 26;
  const x = isWide ? mouth : mouth - bubbleWidth;
  const side = isWide ? 1 : -1;
  pen.fillStyle = palette.panel;
  pen.strokeStyle = palette.line;
  pen.lineWidth = 1.5;
  pen.beginPath();
  pen.roundRect(x, y - 17, bubbleWidth, 34, 17);
  pen.stroke();
  pen.fill();
  pen.beginPath();
  pen.moveTo(mouth + side * 3, y + 7);
  pen.lineTo(mouth - side * 9, y + 16);
  pen.lineTo(mouth + side * 13, y + 15);
  pen.fill();
  pen.fillStyle = palette.ink;
  pen.textAlign = "left";
  pen.fillText(text, x + 13, y + 5);
}

export function drawBoss(scene: BossScene) {
  const { pen, session, width, isWide, isStill, drawSnowCap } = scene;
  const { x, size, floor, reveal } = placeBoss(scene);
  if (reveal === 0) return;
  const { raid } = session;
  const { mood } = session.getSnapshot();
  const picture = pictureAt(pathOf(mood));
  if (!picture) return;
  const recoil = recoilOf(scene);
  const isIdle = isStill || raid.isDefeated;
  const bob = isIdle ? 0 : Math.sin(raid.elapsed * 2) * size * 0.02;
  const shake = Math.sin(raid.elapsed * 60) * recoil * size * 0.03;
  const height = size * (1 - recoil * 0.1);

  pen.save();
  pen.globalAlpha = reveal;
  pen.save();
  pen.beginPath();
  pen.rect(0, 0, width, floor);
  pen.clip();
  pen.drawImage(
    picture,
    x - size / 2 + shake, floor + size * SUNK - height + bob, size, height,
  );
  pen.restore();
  drawSnowCap(x - size * 0.7, floor, size * 1.4);
  drawSpeech(scene, x + size * (isWide ? 0.5 : -0.5), floor - size * 0.72);
  pen.restore();
}

export function drawSnowballs(scene: BossScene) {
  const { pen, bottom, left, family, isWide } = scene;
  const { raid } = scene.session;
  const { x, size, floor } = placeBoss(scene);
  for (const { tap, age } of recentHits(scene)) {
    const isOwn = tap.trader === PLAYER;
    const spread = (((tap.trader * 37) % 100) / 100 - 0.5) * size * 0.55;
    const target = { x: x + spread, y: floor - size * 0.42 };
    const radius = isOwn ? 9 : 5;
    pen.fillStyle = palette.panel;
    pen.strokeStyle = palette.frost;
    pen.lineWidth = 1;

    if (age < FLIGHT_SECONDS) {
      const progress = age / FLIGHT_SECONDS;
      const start = { x: left(tap.settledAt / COLUMN_SECONDS), y: bottom(tap.row + 0.5) };
      const lift = Math.sin(progress * Math.PI) * ARC_HEIGHT;
      pen.beginPath();
      pen.arc(
        start.x + (target.x - start.x) * progress,
        start.y + (target.y - start.y) * progress - lift,
        radius, 0, CIRCLE,
      );
      pen.fill();
      pen.stroke();
      continue;
    }

    const sinceImpact = age - FLIGHT_SECONDS;
    if (sinceImpact < SPLAT_SECONDS) {
      const progress = sinceImpact / SPLAT_SECONDS;
      pen.globalAlpha = 1 - progress;
      for (let piece = 0; piece < 6; piece++) {
        const angle = (piece / 6) * CIRCLE + tap.trader;
        const reach = radius * (1 + progress * 3);
        pen.beginPath();
        pen.arc(
          target.x + Math.cos(angle) * reach,
          target.y + Math.sin(angle) * reach,
          radius * 0.45, 0, CIRCLE,
        );
        pen.fill();
        pen.stroke();
      }
    }
    if (isOwn) {
      const progress = sinceImpact / DAMAGE_SECONDS;
      const damage = (tap.spent * (1 - feeAt(columnAt(tap.settledAt)))) / raid.curve.target;
      pen.globalAlpha = 1 - progress ** 3;
      const text = `-${(damage * 100).toFixed(1)}% HP`;
      const middle = floor - size * (isWide ? 1.02 : 0.6) - progress * 24;
      pen.font = `500 16px ${family}`;
      const badgeWidth = pen.measureText(text).width + 22;
      pen.strokeStyle = palette.red;
      pen.lineWidth = 1.5;
      pen.beginPath();
      pen.roundRect(x - badgeWidth / 2, middle - 15, badgeWidth, 30, 15);
      pen.fill();
      pen.stroke();
      pen.fillStyle = palette.red;
      pen.textAlign = "center";
      pen.fillText(text, x, middle + 5.5);
    }
    pen.globalAlpha = 1;
  }
}
