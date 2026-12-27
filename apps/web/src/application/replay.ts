import { RaidSession, SIMULATION_STEP } from "./raid-session.ts";

const sessionAt = (seed: number, time: number) =>
  new RaidSession(seed, time > 0 ? time + SIMULATION_STEP / 2 : 0);

export class RaidReplay {
  session: RaidSession;
  #seed: number;
  #pending = 0;

  constructor(seed: number, time: number) {
    this.#seed = seed;
    this.session = sessionAt(seed, time);
  }

  get isOver() {
    return this.session.raid.isDefeated;
  }

  get time() {
    return this.session.raid.elapsed;
  }

  seek(time: number) {
    this.#pending = 0;
    this.session = sessionAt(this.#seed, time);
  }

  advance(seconds: number) {
    this.#pending += seconds;
    while (this.#pending >= SIMULATION_STEP && !this.isOver) {
      this.#pending -= SIMULATION_STEP;
      this.session.advance(SIMULATION_STEP);
    }
  }
}
