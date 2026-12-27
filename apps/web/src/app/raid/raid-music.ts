export type Tone = {
  from: number;
  to?: number;
  seconds: number;
  gain: number;
  wave?: OscillatorType;
  delay?: number;
};

export type Hiss = {
  filter: BiquadFilterType;
  hertz: number;
  seconds: number;
  gain: number;
  delay?: number;
};

export const STEPS_PER_BEAT = 4;

const ROOT_HZ = 261.63;
const STEPS_PER_BAR = 16;
const FIGHT_ROW = 7;
const FINAL_ROW = 13;
const CHORDS = [
  [0, 3, 7],
  [-4, 0, 3],
  [3, 7, 10],
  [-2, 2, 5],
];
const BASS_STEPS = [0, 3, 6, 8, 11, 14];
const SLEIGH_STEPS = [4, 12];
const ARPEGGIO = [0, 1, 2, 1, 2, 0, 1, 2];

export const semitone = (steps: number) => ROOT_HZ * 2 ** (steps / 12);

export function composeStep(step: number, row: number) {
  const isFight = row >= FIGHT_ROW;
  const isFinal = row >= FINAL_ROW;
  const beat = step % STEPS_PER_BAR;
  const chord = CHORDS[Math.floor(step / STEPS_PER_BAR) % CHORDS.length];
  const notes: (Tone | Hiss)[] = [];

  if (beat % (isFight ? 4 : 8) === 0) {
    notes.push({ from: 140, to: 42, seconds: 0.16, gain: 0.42 });
  }
  if (BASS_STEPS.includes(beat)) {
    const from = semitone(chord[0] - 24);
    notes.push({ from, seconds: 0.2, gain: 0.2, wave: "triangle" });
    notes.push({ from: from * 2, seconds: 0.12, gain: 0.03, wave: "sawtooth" });
  }
  if (isFinal || step % 2 === 0) {
    const tone = chord[ARPEGGIO[(isFinal ? beat : beat / 2) % ARPEGGIO.length]];
    notes.push({ from: semitone(tone + 12), seconds: 0.22, gain: 0.1, wave: "triangle" });
  }
  if (SLEIGH_STEPS.includes(beat)) {
    notes.push({ filter: "highpass", hertz: 6500, seconds: 0.14, gain: 0.1 });
  }
  if (isFight && beat % 4 === 2) {
    notes.push({ filter: "highpass", hertz: 9000, seconds: 0.04, gain: 0.08 });
  }
  if (beat === 0) {
    for (const tone of chord) {
      notes.push({ from: semitone(tone), seconds: 1.8, gain: 0.045 });
    }
  }
  return { tempo: isFinal ? 144 : isFight ? 122 : 108, notes };
}
