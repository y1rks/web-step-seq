import {
  start,
  getTransport,
  getDraw,
  MembraneSynth,
  NoiseSynth,
  MetalSynth,
  MonoSynth,
  Sequence,
} from 'tone';

export const CHROMATIC_NOTES = [];
for (let octave = 1; octave <= 3; octave++) {
  for (const name of ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']) {
    CHROMATIC_NOTES.push(`${name}${octave}`);
  }
}

const kick = new MembraneSynth({
  pitchDecay: 0.05,
  octaves: 10,
  envelope: { attack: 0.001, decay: 0.4, sustain: 0, release: 0.2 },
}).toDestination();

const snare = new NoiseSynth({
  noise: { type: 'white' },
  envelope: { attack: 0.001, decay: 0.2, sustain: 0, release: 0.1 },
}).toDestination();

const hihat = new MetalSynth({
  frequency: 400,
  envelope: { attack: 0.001, decay: 0.08, release: 0.01 },
  harmonicity: 5.1,
  modulationIndex: 32,
  resonance: 4000,
  octaves: 1.5,
}).toDestination();

const clap = new NoiseSynth({
  noise: { type: 'pink' },
  envelope: { attack: 0.005, decay: 0.1, sustain: 0, release: 0.05 },
}).toDestination();

const bass = new MonoSynth({
  oscillator: { type: 'sine' },
  envelope: { attack: 0.01, decay: 0.3, sustain: 0.7, release: 0.2 },
  filterEnvelope: {
    attack: 0.01,
    decay: 0.1,
    sustain: 1.0,
    release: 0.2,
    baseFrequency: 800,
    octaves: 0,
  },
}).toDestination();

let drumStateRef = {
  kick:  Array(16).fill(false),
  snare: Array(16).fill(false),
  hihat: Array(16).fill(false),
  clap:  Array(16).fill(false),
};
let bassStateRef = Array.from({ length: 16 }, () => ({ on: false, note: 'C2' }));
let stepCallback = null;
let globalMuted = false;

export function setDrumState(state) { drumStateRef = state; }
export function setBassState(state) { bassStateRef = state; }
export function setStepCallback(cb) { stepCallback = cb; }
export function setGlobalMuted(muted) { globalMuted = muted; }

const seq = new Sequence(
  (time, step) => {
    const d = drumStateRef;
    const b = bassStateRef;

    if (!globalMuted) {
      if (d.kick[step])  kick.triggerAttackRelease('C1', '8n', time);
      if (d.snare[step]) snare.triggerAttackRelease('8n', time);
      if (d.hihat[step]) hihat.triggerAttackRelease('16n', time);
      if (d.clap[step])  clap.triggerAttackRelease('8n', time);
      if (b[step]?.on)   bass.triggerAttackRelease(b[step].note, '8n', time);
    }

    getDraw().schedule(() => {
      if (stepCallback) stepCallback(step);
    }, time);
  },
  [...Array(16).keys()],
  '16n'
);

export async function startTransport(bpm) {
  await start();
  const t = getTransport();
  t.stop();
  seq.stop();
  t.bpm.value = bpm;
  seq.start(0);
  t.start();
}

export function stopTransport() {
  getTransport().stop();
  seq.stop();
}

export function updateBpm(bpm) {
  getTransport().bpm.value = bpm;
}
