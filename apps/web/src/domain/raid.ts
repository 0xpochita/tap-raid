export type Raid = {
  id: number;
  hp: number;
  maxHp: number;
};

export const isDefeated = (raid: Raid) => raid.hp === 0;
