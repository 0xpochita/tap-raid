import "server-only";
import type { RaidGateway } from "@/application/raid-gateway";

const API_URL = process.env.API_URL ?? "http://127.0.0.1:8080";

type RaidBody = { id: number; hp: number; max_hp: number };

export const raidGateway: RaidGateway = {
  async get(id) {
    const response = await fetch(`${API_URL}/raids/${id}`);
    if (!response.ok) throw new Error(`GET raid ${id}: ${response.status}`);
    const body: RaidBody = await response.json();
    return { id: body.id, hp: body.hp, maxHp: body.max_hp };
  },

  async tap(id) {
    const response = await fetch(`${API_URL}/raids/${id}/taps`, {
      method: "POST",
    });
    // 409: someone else landed the final tap first.
    if (!response.ok && response.status !== 409) {
      throw new Error(`POST tap ${id}: ${response.status}`);
    }
  },
};
