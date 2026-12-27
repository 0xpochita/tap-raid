export const PLAYER = 0;

export type PlayStyle = {
  name: string;
  summary: string;
  trapShare: number;
  rowReach: number;
};

const names = [
  "Solar Sled", "Meteor Mitten", "Jolly Jup", "Bonkers Bo", "Hat Weather",
  "Waddle Wade", "Pumpernickel", "Stable Stan", "Jito Jingles", "Pythia Frost",
  "Ray of Snow", "Poppy Pop", "Orca Otto", "Kamino Kris", "Helium Holly",
  "Milo Mint", "Shady Whiskers", "Wick Wizard", "Lofi Luna", "Golden Doggo",
  "Beanie Pete", "Polar Pablo", "Rusty Panda", "Zorp", "Bones",
  "Foxy Fade", "Owl Capone", "Nerdy Nell", "Byte Boy", "Top Hat Frost",
  "Froggy Flip", "Silver Kai", "King Catnip", "Bearded Ben", "Violet Vex",
  "Grandpa Gains", "Bear Hug Bea", "Biscuit", "Laser Lorn", "Emperor Ice",
];

const styles: PlayStyle[] = [
  { name: "All-rounder", summary: "Mixes strikes and traps", trapShare: 0.4, rowReach: 4 },
  { name: "Striker", summary: "Buys at the price right now", trapShare: 0.1, rowReach: 4 },
  { name: "Trapper", summary: "Sets traps close to the price", trapShare: 0.8, rowReach: 2 },
  { name: "Climber", summary: "Sets traps far above the price", trapShare: 0.5, rowReach: 5 },
];

export const raiderName = (trader: number) =>
  trader === PLAYER ? "You" : names[(trader - 1) % names.length];

export const styleOf = (trader: number) => styles[trader % styles.length];

export const raiderSlug = (trader: number) =>
  raiderName(trader).toLowerCase().replaceAll(" ", "-");
