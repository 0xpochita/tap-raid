import { seededRandom } from "@/application/crowd";

type Pen = CanvasRenderingContext2D;

const GRID = 16;
const SCALE = 6;
const SEED = 4211;
const INK = "#120f1a";
const WHITE = "#f9f9fb";

const backdrops = ["#6e85b7", "#f5bd00", "#c96b8f", "#24c98d", "#6e45ff", "#f76727", "#8fb8de", "#3d3a5c", "#d9c7a3", "#e05a4e"];
const outfits = ["#1f1d2b", "#f54b00", "#2f6fde", "#f9f9fb", "#7a3fd1", "#1f8a5b", "#c23b3b", "#e8b923"];
const hairs = ["#1a1420", "#6b3f22", "#d9a441", "#e6e6f0", "#e0499a", "#3ec7c2", "#8b2f2f"];

const species = [
  { name: "human", skins: ["#f2c79b", "#d99a6c", "#9c6240", "#5f3a26", "#ffe0c2"] },
  { name: "cat", skins: ["#e8954a", "#5b5b6e", "#f1ece2", "#2c2836"] },
  { name: "robot", skins: ["#a9b4c4", "#d6a53c", "#6f8fb0"] },
  { name: "alien", skins: ["#7fd86a", "#5cc8e8", "#b48bff"] },
  { name: "skull", skins: ["#ece8dc", "#cfd6e6"] },
];
const hats = ["none", "hair", "long", "mohawk", "beanie", "cap", "santa", "crown", "hood"];
const eyewear = ["plain", "plain", "lasers", "shades", "cinema", "visor", "sleepy"];
const mouths = ["flat", "smile", "gold", "tongue"];

const portraits = new Map<number, HTMLCanvasElement>();

function paintPortrait(pen: Pen, id: number) {
  const random = seededRandom(SEED + id * 97);
  const pick = <T,>(options: T[]) => options[Math.floor(random() * options.length)];
  const block = (color: string, x: number, y: number, width = 1, height = 1) => {
    pen.fillStyle = color;
    pen.fillRect(x, y, width, height);
  };
  const kind = species[id % 3 === 0 ? 1 + Math.floor(random() * 4) : 0];
  const skin = pick(kind.skins);
  const outfit = pick(outfits);
  const hair = pick(hairs);
  const hat = kind.name === "robot" ? "none" : pick(hats);
  const eyes = pick(eyewear);
  const mouth = pick(mouths);

  block(pick(backdrops), 0, 0, GRID, GRID);
  if (hat === "hood") block(outfit, 3, 2, 10, 12);
  if (hat === "long") block(hair, 3, 3, 10, 10);
  block(INK, 2, 13, 12, 3);
  block(outfit, 3, 13, 10, 3);
  block(skin, 6, 11, 4, 3);
  if (random() < 0.35) {
    block("#f5bd00", 5, 13);
    block("#f5bd00", 6, 14, 4);
    block("#f5bd00", 10, 13);
  }
  block(skin, 4, 4, 8, 8);
  block("rgba(18, 15, 26, 0.16)", 11, 4, 1, 8);
  block("rgba(18, 15, 26, 0.16)", 4, 11, 8, 1);

  if (kind.name === "human") {
    block(skin, 3, 7, 1, 2);
    block(skin, 12, 7, 1, 2);
  } else if (kind.name === "cat") {
    block(skin, 4, 2, 2, 2);
    block(skin, 10, 2, 2, 2);
    block("#f2a0b5", 7, 9, 2);
  } else if (kind.name === "robot") {
    block(INK, 7, 2, 1, 2);
    block("#f54b00", 7, 1);
    block(INK, 3, 7, 1, 2);
    block(INK, 12, 7, 1, 2);
  } else if (kind.name === "alien") {
    block(skin, 3, 3, 10, 5);
  } else {
    block(INK, 7, 9, 2);
  }

  if (hat === "hair") {
    block(hair, 4, 2, 8, 3);
    block(hair, 3, 4, 2, 3);
  } else if (hat === "long") {
    block(hair, 4, 3, 8, 2);
  } else if (hat === "mohawk") {
    block(hair, 7, 0, 2, 5);
  } else if (hat === "beanie") {
    block(outfit, 4, 2, 8, 2);
    block(hair, 3, 4, 10, 1);
  } else if (hat === "cap") {
    block(outfit, 4, 2, 8, 3);
    block(INK, 9, 4, 5, 1);
  } else if (hat === "santa") {
    block("#d92f2f", 4, 1, 7, 3);
    block("#d92f2f", 11, 2, 2, 3);
    block(WHITE, 3, 4, 9, 1);
    block(WHITE, 12, 5, 2, 2);
  } else if (hat === "crown") {
    block("#f5bd00", 4, 3, 8, 2);
    for (const spike of [4, 7, 11]) block("#f5bd00", spike, 1, 1, 2);
    block("#e0499a", 8, 3);
  }

  if (eyes === "plain") {
    block(WHITE, 5, 7, 2);
    block(WHITE, 9, 7, 2);
    block(INK, 6, 7);
    block(INK, 10, 7);
  } else if (eyes === "lasers") {
    block("#ff2b2b", 5, 7, 11, 1);
    block("#ffd0c2", 5, 7, 2);
    block("#ffd0c2", 9, 7, 2);
  } else if (eyes === "shades") {
    block(INK, 4, 6, 8, 1);
    block(INK, 5, 7, 2);
    block(INK, 9, 7, 2);
  } else if (eyes === "cinema") {
    block(WHITE, 4, 6, 8, 3);
    block("#2f6fde", 5, 7, 2);
    block("#d92f2f", 9, 7, 2);
  } else if (eyes === "visor") {
    block(INK, 3, 6, 10, 3);
    block("#3ec7c2", 4, 7, 8);
  } else {
    block(INK, 5, 8, 2);
    block(INK, 9, 8, 2);
  }

  block(mouth === "gold" ? "#f5bd00" : INK, 6, 10, 4);
  if (mouth === "smile") block(INK, 10, 9);
  if (mouth === "tongue") block("#f2657d", 8, 11);
}

export function portraitOf(id: number) {
  const known = portraits.get(id);
  if (known) return known;
  const canvas = document.createElement("canvas");
  canvas.width = GRID * SCALE;
  canvas.height = GRID * SCALE;
  const pen = canvas.getContext("2d");
  if (pen) {
    pen.scale(SCALE, SCALE);
    paintPortrait(pen, id);
  }
  portraits.set(id, canvas);
  return canvas;
}
