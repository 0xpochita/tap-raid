import type { Raid } from "@/domain/raid";

/** Port: what the UI needs from the raid backend. */
export type RaidGateway = {
  get(id: number): Promise<Raid>;
  /** Tapping an already defeated raid is a no-op. */
  tap(id: number): Promise<void>;
};
