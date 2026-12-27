import { PLAYER } from "@/application/raid-board";
import type { RaidControls } from "@/application/raid-board";
import { ROWS } from "@/domain/curve";
import type { RaidView } from "@/domain/raid";
import { STEPS_PER_BEAT, composeStep, semitone } from "./raid-music";
import type { Hiss, Tone } from "./raid-music";

const VOLUME = 0.6;
const SILENCE = 0.0001;
const CROWD_GAP = 0.09;
const SALE_GAP = 1.5;
const LOOKAHEAD = 0.2;
const NOISE_SECONDS = 0.5;
const TUNE = [0, 3, 7, 3, 5, 8, 12, 8, 7, 10, 14, 10, 12, 15, 19, 24];
const CHAIN_SCALE = [7, 10, 12, 15, 17, 19, 22, 24, 27, 29, 31, 34];
const SLEIGH_BELLS = [2093, 2637, 2093, 3136];
const FINALE_CHORD = [0, 7, 12, 16, 19, 24];


const observe = (raid: RaidView) => ({
  raid,
  ownHits: raid.wallets[PLAYER].hits,
  ownMisses: raid.wallets[PLAYER].misses,
  ownOpened: raid.taps.filter(
    (tap) => tap.trader === PLAYER && tap.touchedAt <= raid.elapsed,
  ).length,
  ownTraps: raid.taps.filter(
    (tap) => tap.trader === PLAYER && tap.status === "waiting",
  ).length,
  crowdHits: raid.wallets.reduce(
    (total, wallet, trader) => total + (trader === PLAYER ? 0 : wallet.hits),
    0,
  ),
  brokenRows: raid.isDefeated ? ROWS : raid.row,
  armourBreakAt: raid.lastArmourBreakAt,
  saleAt: raid.lastSaleAt,
});

export class RaidSound {
  #context: AudioContext | null = null;
  #output: GainNode | null = null;
  #noise: AudioBuffer | null = null;
  #isMuted = false;
  #seen: ReturnType<typeof observe> | null = null;
  #nextCrowdAt = 0;
  #nextSaleAt = 0;
  #nextStepAt = 0;
  #musicStep = 0;

  unlock() {
    if (!this.#context) {
      const context = new AudioContext();
      const limiter = context.createDynamicsCompressor();
      this.#output = context.createGain();
      this.#output.gain.value = this.#isMuted ? 0 : VOLUME;
      this.#output.connect(limiter).connect(context.destination);
      this.#noise = context.createBuffer(
        1,
        context.sampleRate * NOISE_SECONDS,
        context.sampleRate,
      );
      const samples = this.#noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      this.#context = context;
    }
    if (this.#context.state === "suspended") void this.#context.resume();
  }

  mute(isMuted: boolean) {
    this.#isMuted = isMuted;
    if (this.#output) this.#output.gain.value = isMuted ? 0 : VOLUME;
  }

  close() {
    void this.#context?.close();
    this.#context = null;
    this.#seen = null;
    this.#nextStepAt = 0;
    this.#nextCrowdAt = 0;
    this.#nextSaleAt = 0;
  }

  follow({ raid }: RaidControls, isStill: boolean) {
    const now = observe(raid);
    const before = this.#seen?.raid === raid ? this.#seen : now;
    now.brokenRows = Math.max(now.brokenRows, before.brokenRows);
    this.#seen = now;
    if (!this.#context) return;
    const time = this.#context.currentTime;
    const canVibrate = !isStill && !this.#isMuted;

    if (now.ownHits > before.ownHits) this.#playReward();
    if (now.ownOpened > before.ownOpened) {
      this.#playOpening();
      if (canVibrate) navigator.vibrate?.(25);
    }
    if (now.ownTraps > before.ownTraps) this.#playTrap();
    if (now.ownMisses > before.ownMisses) this.#playMoneySafe();
    if (now.crowdHits > before.crowdHits && time >= this.#nextCrowdAt) {
      this.#nextCrowdAt = time + CROWD_GAP;
      this.#playCrowdHit(raid.chain);
    }
    if (now.saleAt > before.saleAt && time >= this.#nextSaleAt) {
      this.#nextSaleAt = time + SALE_GAP;
      this.#playSlurp();
    }
    if (now.armourBreakAt > before.armourBreakAt) {
      this.#playIceCrack();
      if (canVibrate) navigator.vibrate?.([40, 30, 70]);
    }
    if (now.brokenRows > before.brokenRows) {
      if (raid.isDefeated) this.#playFinale();
      else this.#playBell(TUNE[now.brokenRows - 1]);
    }
    this.#playMusic(raid, time);
  }

  click() {
    this.#hiss({ filter: "bandpass", hertz: 3200, seconds: 0.03, gain: 0.6 });
    this.#tone({ from: 1500, to: 500, seconds: 0.045, gain: 0.35, wave: "square" });
    this.#tone({ from: 240, to: 110, seconds: 0.06, gain: 0.4 });
  }

  #playMusic(raid: RaidView, time: number) {
    if (raid.isDefeated) {
      this.#musicStep = 0;
      this.#nextStepAt = 0;
      return;
    }
    if (this.#nextStepAt < time) this.#nextStepAt = time + 0.05;
    while (this.#nextStepAt < time + LOOKAHEAD) {
      const { tempo, notes } = composeStep(this.#musicStep, raid.row);
      const delay = this.#nextStepAt - time;
      for (const note of notes) {
        if ("filter" in note) this.#hiss({ ...note, delay });
        else this.#tone({ ...note, delay });
      }
      this.#musicStep += 1;
      this.#nextStepAt += 60 / tempo / STEPS_PER_BEAT;
    }
  }

  #playOpening() {
    this.#tone({ from: 190, to: 60, seconds: 0.18, gain: 0.8 });
    this.#hiss({ filter: "highpass", hertz: 2500, seconds: 0.12, gain: 0.3 });
    SLEIGH_BELLS.forEach((from, index) =>
      this.#tone({ from, seconds: 0.16, gain: 0.12, wave: "triangle", delay: 0.04 + index * 0.07 }),
    );
  }

  #playReward() {
    this.#tone({ from: 620, to: 1240, seconds: 0.1, gain: 0.3, wave: "triangle" });
    this.#tone({ from: 1568, seconds: 0.22, gain: 0.16, wave: "triangle", delay: 0.09 });
  }

  #playTrap() {
    this.#tone({ from: 900, to: 700, seconds: 0.05, gain: 0.25, wave: "triangle" });
    this.#tone({ from: 1300, seconds: 0.05, gain: 0.2, wave: "triangle", delay: 0.07 });
  }

  #playMoneySafe() {
    this.#tone({ from: 523, seconds: 0.12, gain: 0.2 });
    this.#tone({ from: 784, seconds: 0.2, gain: 0.2, delay: 0.1 });
  }

  #playCrowdHit(chain: number) {
    const step = Math.min(chain, CHAIN_SCALE.length - 1);
    const pitch = semitone(CHAIN_SCALE[step]);
    this.#tone({ from: pitch, to: pitch * 1.4, seconds: 0.05, gain: 0.08, wave: "triangle" });
  }

  #playSlurp() {
    this.#tone({ from: 260, to: 520, seconds: 0.3, gain: 0.12, wave: "sawtooth" });
    this.#tone({ from: 180, to: 120, seconds: 0.35, gain: 0.25, delay: 0.3 });
  }

  #playIceCrack() {
    this.#hiss({ filter: "highpass", hertz: 3500, seconds: 0.35, gain: 0.5 });
    this.#hiss({ filter: "bandpass", hertz: 900, seconds: 0.12, gain: 0.7 });
    this.#tone({ from: 120, to: 40, seconds: 0.4, gain: 0.8 });
    [2637, 3520, 3136].forEach((from, index) =>
      this.#tone({ from, seconds: 0.25, gain: 0.1, delay: 0.05 + index * 0.06 }),
    );
  }

  #playFinale() {
    TUNE.forEach((steps, index) => this.#playBell(steps, index * 0.11));
    for (const steps of FINALE_CHORD) this.#playBell(steps, TUNE.length * 0.11 + 0.05);
  }

  #playBell(steps: number, delay = 0) {
    const from = semitone(steps);
    this.#tone({ from, seconds: 0.7, gain: 0.3, wave: "triangle", delay });
    this.#tone({ from: from * 3, seconds: 0.25, gain: 0.07, delay });
  }

  #tone({ from, to = from, seconds, gain, wave = "sine", delay = 0 }: Tone) {
    if (!this.#context) return;
    const start = this.#context.currentTime + delay;
    const oscillator = this.#context.createOscillator();
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(to, start + seconds);
    this.#shape(oscillator, start, seconds, gain);
  }

  #hiss({ filter, hertz, seconds, gain, delay = 0 }: Hiss) {
    if (!this.#context) return;
    const source = this.#context.createBufferSource();
    const shaper = this.#context.createBiquadFilter();
    source.buffer = this.#noise;
    shaper.type = filter;
    shaper.frequency.value = hertz;
    source.connect(shaper);
    const start = this.#context.currentTime + delay;
    this.#shape(source, start, seconds, gain, shaper);
  }

  #shape(
    source: AudioScheduledSourceNode,
    start: number,
    seconds: number,
    gain: number,
    tail: AudioNode = source,
  ) {
    if (!this.#context || !this.#output) return;
    const envelope = this.#context.createGain();
    envelope.gain.setValueAtTime(SILENCE, start);
    envelope.gain.exponentialRampToValueAtTime(gain, start + 0.005);
    envelope.gain.exponentialRampToValueAtTime(SILENCE, start + seconds);
    tail.connect(envelope).connect(this.#output);
    source.start(start);
    source.stop(start + seconds);
  }
}
