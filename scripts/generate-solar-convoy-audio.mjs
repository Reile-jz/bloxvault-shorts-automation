#!/usr/bin/env node
/**
 * Deterministic audio generator for "solar-convoy-48".
 *
 * Zero dependencies: pure Node.js (`node:fs`, `node:buffer`, `node:path`).
 * Output: public/audio/solar-convoy-mix.wav — 48.0 s, 44.1 kHz, 16-bit stereo.
 *
 * All noise comes from a seeded xorshift32 PRNG (no Math.random), all pitch
 * sweeps use analytically integrated phase — byte-identical on every run.
 *
 * Musical arrangement (122 BPM):
 *   Acts 1-4 (0.0-39.0 s, frames 0-1170) — dark-sunset synthwave in F minor
 *     (Fm -> Db -> Ab -> Eb): detuned rhodes/pluck chords
 *     (sin(w) + 0.3 sin(2w) + 0.1 sin(3w), decay exp(-7.2t), pan +/-0.28),
 *     pitched kick 135 -> 46 Hz, bandpassed clap 1.3-3.5 kHz, shuffled 16th
 *     hats and warm LP sub-bass (F1, Db1, Ab1, Eb1). Hats/bass energy lifts
 *     through Acts 2-3 (frames 270-870 / 9.0-29.0 s).
 *   Act 5 finale (39.0-48.0 s, frames 1170-1440) — triumphant modulate into
 *     Ab -> Eb -> Bb -> Cm with warm sustained brass/pad chords as Outpost
 *     Dawn ignites.
 *
 * Frame-synced story SFX (30 fps => 1 frame = 1/30 s):
 *   frame 18   (0.600 s)  reactor hum + turbine ignition sweep
 *   frame 275  (9.167 s)  harvester plasma horn + diesel rumble (ambush)
 *   frames 340 / 430 / 520  laser zaps + Doppler magma-boulder whooshes
 *   frame 585  (19.500 s) metallic harpoon launch + magnetic lock clank
 *   frame 810  (27.000 s) explosive bolt shear + turbo spool-up
 *   frame 870  (29.000 s) sub drop + plasma overdrive roar 29.0-36.0 s
 *   frame 1050 (35.000 s) distant metallic crash (harvester falls)
 *   frame 1170 (39.000 s) clean landing thud + dust whoosh
 *   frame 1260 (42.000 s) ascending crystalline C5-G5-C6-E6-G6 chime
 */
import { Buffer } from 'node:buffer';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const OUT_PATH = join(scriptDir, '..', 'public', 'audio', 'solar-convoy-mix.wav');

const SR = 44100;
const DURATION = 48.0;
const SAMPLES = Math.round(SR * DURATION); // 2116800
const GROOVE_END = 39.0; // act 5 finale takes over here
const TAU = Math.PI * 2;

const BPM = 122;
const BEAT = 60 / BPM; // 0.491803 s
const BAR = BEAT * 4; // 1.967213 s
const SIXTEENTH = BEAT / 4;

const L = new Float64Array(SAMPLES);
const R = new Float64Array(SAMPLES);
const pluckL = new Float64Array(SAMPLES);
const pluckR = new Float64Array(SAMPLES);
const melodyBuf = new Float64Array(SAMPLES);
const subBuf = new Float64Array(SAMPLES);
const padBuf = new Float64Array(SAMPLES);

// ---------- deterministic noise (xorshift32) ----------
let prng = 0x3751b4a9 | 0;
function noise() {
  prng ^= prng << 13;
  prng |= 0;
  prng ^= prng >>> 17;
  prng ^= prng << 5;
  prng |= 0;
  return (prng >>> 0) / 2147483648 - 1; // [-1, 1)
}

const soft = (x) => Math.tanh(x);
const saw = (phase) => 2 * (phase - Math.floor(phase)) - 1;
const frameSec = (f) => f / 30;
const midiHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

function grooveGain(t) {
  if (t >= GROOVE_END) return 0;
  if (t > GROOVE_END - 0.8) return (GROOVE_END - t) / 0.8;
  return 1;
}

// Acts 2-3 energy lift (frames 270-870 => 9.0-29.0 s).
function intensity(t) {
  if (t < 8.2) return 1;
  if (t < 9.6) return 1 + (0.3 * (t - 8.2)) / 1.4;
  if (t < 27.6) return 1.3;
  if (t < 29.4) return 1.3 - (0.3 * (t - 27.6)) / 1.8;
  return 1;
}

// ---------- rhodes/pluck timbre: sine + soft 2nd/3rd harmonics ----------
function pluckVoice(f, t, decay) {
  const w = TAU * f * t;
  return (Math.sin(w) + 0.3 * Math.sin(2 * w) + 0.1 * Math.sin(3 * w)) * Math.exp(-t * decay);
}

// ---------- chords: Fm -> Db -> Ab -> Eb ----------
const CHORDS = [
  [174.61, 207.65, 261.63], // Fm:  F3 Ab3 C4
  [138.59, 174.61, 207.65], // Db:  Db3 F3 Ab3
  [207.65, 261.63, 311.13], // Ab:  Ab3 C4 Eb4
  [155.56, 196.0, 233.08], // Eb:  Eb3 G3 Bb3
];
const SUB_ROOTS = [43.65, 34.65, 51.91, 38.89]; // F1, Db1, Ab1, Eb1

const PLUCK_STEPS = [0, 3, 6, 10, 12, 14];

function renderChords() {
  const detune = Math.pow(2, 5 / 1200); // +/- 5 cents
  for (let bar = 0; bar * BAR < GROOVE_END; bar++) {
    const t0 = bar * BAR;
    const chord = CHORDS[bar % 4];
    for (const step of PLUCK_STEPS) {
      const ts = t0 + step * SIXTEENTH;
      if (ts >= GROOVE_END) continue;
      const accent = step === 0 ? 1 : step === 6 || step === 10 ? 0.85 : 0.65;
      for (let v = 0; v < chord.length; v++) {
        const f = chord[v] * (v === 0 ? 0.5 : 1); // soft octave-down root
        for (let d = 0; d < 2; d++) {
          const ff = d === 0 ? f * detune : f / detune;
          const pan = d === 0 ? -0.28 : 0.28;
          const start = Math.max(0, Math.floor(ts * SR));
          const end = Math.min(SAMPLES, Math.ceil((ts + 1.1) * SR));
          const ang = ((pan + 1) * Math.PI) / 4;
          const gl = Math.cos(ang);
          const gr = Math.sin(ang);
          for (let i = start; i < end; i++) {
            const t = (i - ts * SR) / SR;
            if (t < 0) continue;
            const g = pluckVoice(ff, t, 7.2) * 0.105 * accent * grooveGain(ts + t);
            pluckL[i] += g * gl;
            pluckR[i] += g * gr;
          }
        }
      }
    }
  }
}

// ---------- F-minor pentatonic pluck melody ----------
const MELODY = [
  // bar 1 (Fm)
  72, null, 65, null, 68, null, 70, null, 72, null, 75, null, 72, null, 70, 68,
  // bar 2 (Db)
  65, null, 72, null, 70, null, 68, null, 65, null, 68, null, 70, null, 72, null,
  // bar 3 (Ab)
  68, null, 75, null, 72, null, 70, null, 68, null, 65, null, 68, null, 70, null,
  // bar 4 (Eb)
  70, null, 68, null, 67, null, 65, null, 63, null, 65, null, 67, null, 68, 70,
];

function renderMelody() {
  const total = Math.floor(GROOVE_END / SIXTEENTH);
  for (let n = 0; n < total; n++) {
    const m = MELODY[n % 64];
    if (m === null || m === undefined) continue;
    const f = midiHz(m);
    const ts = n * SIXTEENTH;
    const start = Math.max(0, Math.floor(ts * SR));
    const end = Math.min(SAMPLES, Math.ceil((ts + 0.7) * SR));
    for (let i = start; i < end; i++) {
      const t = (i - ts * SR) / SR;
      if (t < 0) continue;
      const vib = 1 + 0.003 * Math.sin(TAU * 5.2 * t);
      melodyBuf[i] += pluckVoice(f * vib, t, 6.4) * 0.14 * grooveGain(ts + t);
    }
  }
}

// ---------- punchy drums ----------
function renderKick() {
  const kick = (t0, gain) => {
    const start = Math.max(0, Math.floor(t0 * SR));
    const end = Math.min(SAMPLES, Math.ceil((t0 + 0.32) * SR));
    for (let i = start; i < end; i++) {
      const t = (i - t0 * SR) / SR;
      if (t < 0) continue;
      // 135 -> 46 Hz over ~85 ms; analytic phase.
      const phase = TAU * (46 * t + 89 * 0.062 * (1 - Math.exp(-t / 0.062)));
      const body = Math.sin(phase) * Math.exp(-8 * t);
      const click = noise() * Math.exp(-300 * t) * 0.3;
      const v = (body + click) * gain * grooveGain(t0 + t);
      L[i] += v;
      R[i] += v;
    }
  };
  for (let bar = 0; bar * BAR < GROOVE_END; bar++) {
    const t0 = bar * BAR;
    kick(t0, 0.6); // beat 1
    kick(t0 + 2 * BEAT, 0.58); // beat 3
    kick(t0 + 1.5 * BEAT, 0.36); // "and" of 2
    if (bar % 2 === 1) kick(t0 + 3.5 * BEAT, 0.4); // "and" of 4
  }
}

function renderClap() {
  for (let b = 0; b * BEAT < GROOVE_END; b++) {
    if (b % 2 !== 1) continue; // beats 2 & 4
    const t0 = b * BEAT;
    const start = Math.max(0, Math.floor(t0 * SR));
    const end = Math.min(SAMPLES, Math.ceil((t0 + 0.28) * SR));
    let lpA = 0;
    let lpB = 0;
    const amp = 0.42 * Math.min(1.25, intensity(t0));
    for (let i = start; i < end; i++) {
      const t = (i - t0 * SR) / SR;
      if (t < 0) continue;
      const x = noise();
      lpA += 0.48 * (x - lpA); // ~3.5 kHz top edge
      lpB += 0.15 * (x - lpB); // ~1.3 kHz low edge
      const band = lpA - lpB;
      const env = Math.min(1, t / 0.002) * Math.exp(-12 * t);
      const v = band * env * amp * grooveGain(t0 + t);
      L[i] += v * 0.96;
      R[i] += v * 1.04;
    }
  }
}

function renderHats() {
  const groove = [0.9, 0.35, 0.6, 0.42, 0.82, 0.35, 0.68, 0.48, 0.9, 0.35, 0.6, 0.42, 0.82, 0.38, 0.72, 0.52];
  const swing = SIXTEENTH * 0.17; // shuffled 16ths
  for (let n = 0; n * SIXTEENTH < GROOVE_END - 0.05; n++) {
    const t0 = n * SIXTEENTH + (n % 2 === 1 ? swing : 0);
    const g = groove[n % 16] * 0.13 * Math.min(1.35, intensity(t0));
    const pan = n % 4 === 0 ? -0.22 : n % 4 === 2 ? 0.22 : n % 2 === 1 ? 0.1 : -0.1;
    const start = Math.max(0, Math.floor(t0 * SR));
    const end = Math.min(SAMPLES, Math.ceil((t0 + 0.07) * SR));
    let lp = 0;
    const ang = ((pan + 1) * Math.PI) / 4;
    const gl = Math.cos(ang) * g;
    const gr = Math.sin(ang) * g;
    for (let i = start; i < end; i++) {
      const t = (i - t0 * SR) / SR;
      if (t < 0) continue;
      const x = noise();
      lp += 0.74 * (x - lp);
      const v = (x - lp * 0.32) * Math.exp(-72 * t) * grooveGain(t0 + t);
      L[i] += v * gl;
      R[i] += v * gr;
    }
  }
}

// ---------- warm sub-bass (F1, Db1, Ab1, Eb1) ----------
function renderSub() {
  const eighth = BEAT / 2;
  for (let n = 0; n * eighth < GROOVE_END; n++) {
    const t0 = n * eighth;
    const barIdx = Math.floor(t0 / BAR);
    const root = SUB_ROOTS[barIdx % 4];
    const step = n % 4;
    const f = step === 3 ? root * 2 : step === 2 ? 0 : root; // rolling pattern
    if (f === 0) continue;
    const dur = eighth * 0.94;
    const start = Math.max(0, Math.floor(t0 * SR));
    const end = Math.min(SAMPLES, Math.ceil((t0 + dur) * SR));
    for (let i = start; i < end; i++) {
      const t = (i - t0 * SR) / SR;
      if (t < 0) continue;
      const env = Math.min(1, t / 0.005) * Math.exp(-2.6 * t);
      const tri = 2 * Math.abs(2 * ((f * t) % 1) - 1) - 1;
      subBuf[i] += (tri * 0.6 + Math.sin(TAU * f * t) * 0.55) * env * grooveGain(t0 + t) * Math.min(1.3, intensity(t0));
    }
  }
}

// ---------- Act 5: triumphant Ab -> Eb -> Bb -> Cm brass pads ----------
const FINALE_CHORDS = [
  { t: 39.0, notes: [207.65, 261.63, 311.13, 415.3], root: 51.91 }, // Ab
  { t: 41.25, notes: [155.56, 196.0, 233.08, 311.13], root: 38.89 }, // Eb
  { t: 43.5, notes: [233.08, 293.66, 349.23, 466.16], root: 58.27 }, // Bb
  { t: 45.75, notes: [261.63, 311.13, 392.0, 523.25], root: 32.7 }, // Cm
];

function renderFinale() {
  const hold = 3.1; // each chord swells and overlaps the next
  for (let c = 0; c < FINALE_CHORDS.length; c++) {
    const { t: t0, notes, root } = FINALE_CHORDS[c];
    const start = Math.floor(t0 * SR);
    const end = Math.min(SAMPLES, Math.ceil((t0 + hold) * SR));
    for (let i = start; i < end; i++) {
      const t = (i - t0 * SR) / SR;
      if (t < 0) continue;
      const attack = Math.min(1, t / 0.42);
      const release = t > hold - 0.5 ? Math.max(0, (hold - t) / 0.5) : 1;
      const swell = 0.78 + 0.22 * Math.sin(TAU * 0.4 * t);
      let v = 0;
      for (let k = 0; k < notes.length; k++) {
        const f = notes[k];
        const w = TAU * f * t;
        // warm brass: soft saw pair + low sine body, gentle chorus
        const brass =
          soft(saw(w) * 1.1) * 0.5 +
          soft(saw(w * 1.004) * 1.1) * 0.35 +
          Math.sin(w * 0.5) * 0.28;
        v += brass * (k === 0 ? 0.34 : 0.22);
      }
      // sustained sub root
      v += Math.sin(TAU * root * t) * 0.3;
      v *= 0.085 * attack * release * swell;
      padBuf[i] += v;
    }
  }
  // Finale sub-bass pulses on the half-bar for momentum.
  const pulse = BAR / 2;
  for (let k = 0; 39.0 + k * pulse < 47.6; k++) {
    const t0 = 39.0 + k * pulse;
    const chord = FINALE_CHORDS[Math.min(3, Math.floor((t0 - 39.0) / 2.25))];
    const start = Math.floor(t0 * SR);
    const end = Math.min(SAMPLES, Math.ceil((t0 + pulse * 0.8) * SR));
    for (let i = start; i < end; i++) {
      const t = (i - t0 * SR) / SR;
      if (t < 0) continue;
      const env = Math.min(1, t / 0.01) * Math.exp(-2.2 * t);
      const tri = 2 * Math.abs(2 * ((chord.root * t) % 1) - 1) - 1;
      L[i] += tri * env * 0.16;
      R[i] += tri * env * 0.16;
    }
  }
  // Sparkling high rhodes arpeggio over the finale (Ab major pentatonic).
  const sparkle = [72, 75, 79, 82, 84, 87]; // C5 Eb5 G5 Bb5 C6 Eb6
  for (let k = 0; 39.0 + k * SIXTEENTH * 2 < 47.4; k++) {
    const m = sparkle[k % sparkle.length];
    const ts = 39.0 + k * SIXTEENTH * 2;
    const f = midiHz(m);
    const start = Math.floor(ts * SR);
    const end = Math.min(SAMPLES, Math.ceil((ts + 0.9) * SR));
    for (let i = start; i < end; i++) {
      const t = (i - ts * SR) / SR;
      if (t < 0) continue;
      const v = pluckVoice(f, t, 3.4) * 0.05;
      L[i] += v * (0.8 + 0.2 * Math.sin(TAU * 0.7 * ts));
      R[i] += v * (0.8 - 0.2 * Math.sin(TAU * 0.7 * ts));
    }
  }
}

// ---------- frame 18 (0.6 s): reactor hum + turbine ignition ----------
function renderReactorIgnition() {
  const T = frameSec(18);
  // Reactor hum bed (55 Hz + 110 Hz fifth) with slow shimmer.
  {
    const dur = 2.2;
    const start = Math.floor(T * SR);
    const end = Math.min(SAMPLES, Math.ceil((T + dur) * SR));
    for (let i = start; i < end; i++) {
      const t = (i - start) / SR;
      const env = Math.min(1, t / 0.5) * (t > dur - 0.4 ? (dur - t) / 0.4 : 1);
      const v = (Math.sin(TAU * 55 * t) * 0.5 + Math.sin(TAU * 110 * t) * 0.22 + Math.sin(TAU * 165 * t) * 0.1) * env * 0.16;
      L[i] += v * 0.94;
      R[i] += v * 1.06;
    }
  }
  // Turbine ignition sweep: rising filtered noise + rising core tone.
  {
    const dur = 1.6;
    const start = Math.floor((T + 0.15) * SR);
    const end = Math.min(SAMPLES, Math.ceil((T + 0.15 + dur) * SR));
    let lp = 0;
    for (let i = start; i < end; i++) {
      const t = (i - start) / SR;
      const p = t / dur;
      lp += (0.05 + 0.32 * p) * (noise() - lp);
      const f = 65 + 300 * p * p;
      const v = (lp * 2.6 + Math.sin(TAU * f * t) * 0.24) * (0.08 + 0.6 * p);
      const fade = t > dur - 0.22 ? (dur - t) / 0.22 : 1;
      L[i] += v * 0.9 * fade;
      R[i] += v * 1.1 * fade;
    }
  }
  // Warm solar-core chime (F minor bell).
  const chime = [
    [698.46, 0.075, 3.2],
    [1046.5, 0.05, 4.2],
    [1396.9, 0.028, 5.4],
  ];
  for (const [f, g, dec] of chime) {
    const t0 = T + 0.4;
    const start = Math.floor(t0 * SR);
    const end = Math.min(SAMPLES, Math.ceil((t0 + 1.8) * SR));
    for (let i = start; i < end; i++) {
      const t = (i - t0 * SR) / SR;
      const v = pluckVoice(f, t, dec * 0.55) * g * 2.0;
      L[i] += v * 0.95;
      R[i] += v * 1.05;
    }
  }
}

// ---------- frame 275 (9.167 s): harvester horn + diesel rumble ----------
function renderHarvesterAmbush() {
  const T = frameSec(275);
  // Heavy diesel/plasma horn: detuned low saw cluster, slow swell, 1.9 s.
  {
    const dur = 1.9;
    const start = Math.floor(T * SR);
    const end = Math.min(SAMPLES, Math.ceil((T + dur) * SR));
    for (let i = start; i < end; i++) {
      const t = (i - start) / SR;
      const attack = Math.min(1, t / 0.28);
      const env = attack * Math.exp(-1.05 * t) * (t > dur - 0.4 ? (dur - t) / 0.4 : 1);
      const f = 55 * (1 + 0.012 * Math.sin(TAU * 4.3 * t));
      const v =
        (soft(saw(TAU * f * t) * 1.35) * 0.6 +
          soft(saw(TAU * f * 1.5 * t) * 1.1) * 0.4 +
          Math.sin(TAU * f * 0.5 * t) * 0.3) *
        env *
        0.35;
      L[i] += v * 0.88;
      R[i] += v * 1.12;
    }
  }
  // Diesel rumble bed 9.17-13.0 s (band-passed noise, slowly pulsing).
  {
    const dur = 3.8;
    const start = Math.floor(T * SR);
    const end = Math.min(SAMPLES, Math.ceil((T + dur) * SR));
    let lp = 0;
    let bp = 0;
    for (let i = start; i < end; i++) {
      const t = (i - start) / SR;
      const x = noise();
      lp += 0.06 * (x - lp);
      bp += 0.22 * (lp - bp);
      const trem = 0.6 + 0.4 * Math.sin(TAU * 9.5 * t);
      const env = Math.min(1, t / 0.3) * (t > dur - 0.6 ? (dur - t) / 0.6 : 1);
      const v = (bp + lp * 0.6) * trem * env * 0.5;
      L[i] += v * 0.9;
      R[i] += v * 1.1;
    }
  }
}

// ---------- frames 340 / 430 / 520: laser zap + magma whoosh ----------
function renderLaserAndMagma() {
  const hits = [340, 430, 520];
  for (let k = 0; k < hits.length; k++) {
    const T = frameSec(hits[k]);
    const pan = k % 2 === 0 ? -0.55 : 0.55;
    const ang = ((pan + 1) * Math.PI) / 4;

    // Crisp laser zap: fast descending saw + squelchy noise.
    {
      const dur = 0.34;
      const start = Math.floor(T * SR);
      const end = Math.min(SAMPLES, Math.ceil((T + dur) * SR));
      let lp = 0;
      for (let i = start; i < end; i++) {
        const t = (i - start) / SR;
        // 2600 -> 340 Hz exponential drop, analytic phase integral.
        const f0 = 340;
        const f1 = 2600;
        const kDecay = 11.0;
        const phase = TAU * (f0 * t + ((f1 - f0) / kDecay) * (1 - Math.exp(-kDecay * t)));
        const env = Math.min(1, t / 0.004) * Math.exp(-9.5 * t);
        lp += 0.5 * (noise() - lp);
        const v = (soft(saw(phase) * 1.4) * 0.22 + lp * 0.5) * env;
        L[i] += v * Math.cos(ang);
        R[i] += v * Math.sin(ang);
      }
    }

    // Doppler magma-boulder whoosh sweeping past the opposite side.
    {
      const dur = 0.72;
      const start = Math.floor((T + 0.03) * SR);
      const end = Math.min(SAMPLES, Math.ceil((T + 0.03 + dur) * SR));
      let lp = 0;
      let bp = 0;
      const pw = -pan;
      for (let i = start; i < end; i++) {
        const t = (i - start) / SR;
        const p = t / dur;
        const fc = 1700 * Math.pow(0.3, p);
        const fcoef = Math.min(0.9, (2 * Math.sin((Math.PI * fc) / SR)));
        const x = noise();
        lp += fcoef * (x - lp);
        bp += fcoef * (lp - bp);
        const env = Math.sin(Math.PI * Math.pow(p, 0.8)) * 0.5;
        const a2 = ((pw * (1 - 2 * p) + 1) * Math.PI) / 4;
        const v = (bp + lp * 0.32) * env;
        L[i] += v * Math.cos(a2);
        R[i] += v * Math.sin(a2);
      }
    }
  }
}

// ---------- frame 585 (19.5 s): harpoon launch + magnetic clank ----------
function renderHarpoon() {
  const T = frameSec(585);
  // Mechanical launch: short filtered thump + cable whine.
  {
    const dur = 0.45;
    const start = Math.floor(T * SR);
    const end = Math.min(SAMPLES, Math.ceil((T + dur) * SR));
    let lp = 0;
    for (let i = start; i < end; i++) {
      const t = (i - start) / SR;
      lp += 0.15 * (noise() - lp);
      const phase = TAU * (150 * t + (700 * 0.05) * (1 - Math.exp(-t / 0.05)));
      const v =
        (Math.sin(phase) * 0.4 + lp * 1.5) * Math.min(1, t / 0.004) * Math.exp(-8 * t);
      L[i] += v * 0.95;
      R[i] += v * 1.05;
    }
  }
  // Magnetic lock clank: inharmonic metal partials, 0.34 s after launch.
  {
    const t0 = T + 0.34;
    const partials = [220, 347, 521, 843, 1290];
    const start = Math.floor(t0 * SR);
    const end = Math.min(SAMPLES, Math.ceil((t0 + 0.9) * SR));
    for (let i = start; i < end; i++) {
      const t = (i - t0 * SR) / SR;
      let v = 0;
      for (let p = 0; p < partials.length; p++) {
        v += Math.sin(TAU * partials[p] * t + p * 0.7) * Math.exp(-(7 + p * 3.5) * t) * (0.3 / (p + 1));
      }
      v *= 0.9;
      L[i] += v * 0.92;
      R[i] += v * 1.08;
    }
  }
}

// ---------- frame 810 (27.0 s): bolt shear + turbo spool 27-29 s ----------
function renderBoltShearAndSpool() {
  const T = frameSec(810);
  // Explosive bolt shear: broadband crack + low snap.
  {
    const dur = 0.5;
    const start = Math.floor(T * SR);
    const end = Math.min(SAMPLES, Math.ceil((T + dur) * SR));
    let lp = 0;
    for (let i = start; i < end; i++) {
      const t = (i - start) / SR;
      lp += 0.25 * (noise() - lp);
      const burst = (noise() * 0.55 + lp * 1.1) * Math.exp(-26 * t);
      const snap = Math.sin(TAU * (95 * t + 60 * 0.06 * (1 - Math.exp(-t / 0.06)))) * Math.exp(-11 * t) * 0.7;
      const v = burst + snap;
      L[i] += v;
      R[i] += v;
    }
  }
  // High turbo spool rising into the leap.
  {
    const dur = 2.0;
    const start = Math.floor(T * SR);
    const end = Math.min(SAMPLES, Math.ceil((T + dur) * SR));
    let lp = 0;
    for (let i = start; i < end; i++) {
      const t = (i - start) / SR;
      const p = t / dur;
      lp += (0.12 + 0.4 * p) * (noise() - lp);
      const f = 120 + 640 * p * p;
      const trem = 0.85 + 0.15 * Math.sin(TAU * (14 + 26 * p) * t);
      const v = (lp * 2.0 + soft(saw(TAU * f * t) * 1.2) * 0.2) * (0.08 + 0.42 * p) * trem;
      L[i] += v * 0.9;
      R[i] += v * 1.1;
    }
  }
}

// ---------- frame 870 (29.0 s): sub drop + plasma overdrive 29-36 s ----------
function renderClimax() {
  const T = frameSec(870);
  // Deep sub-bass drop.
  {
    const dur = 2.6;
    const start = Math.floor(T * SR);
    const end = Math.min(SAMPLES, Math.ceil((T + dur) * SR));
    for (let i = start; i < end; i++) {
      const t = (i - T * SR) / SR;
      const kDecay = 1.1;
      const phase = TAU * (28 * t + (32 / kDecay) * (1 - Math.exp(-kDecay * t)));
      const v = Math.sin(phase) * Math.exp(-0.9 * t) * 0.9;
      L[i] += v;
      R[i] += v;
    }
  }
  // Rising plasma overdrive roar 29.0-36.0 s.
  {
    const dur = 7.0;
    const start = Math.floor(T * SR);
    const end = Math.min(SAMPLES, Math.ceil((T + dur) * SR));
    let lp = 0;
    for (let i = start; i < end; i++) {
      const t = (i - start) / SR;
      const p = t / dur;
      const arc = Math.sin(Math.PI * Math.min(1, p * 1.15));
      lp += (0.07 + 0.36 * p) * (noise() - lp);
      const f = 85 + 300 * p * p + 20 * Math.sin(TAU * 3.4 * t);
      const trem = 0.82 + 0.18 * Math.sin(TAU * (5 + 11 * p) * t);
      const v = (lp * 2.3 + soft(saw(TAU * f * t) * 1.05) * 0.26) * (0.14 + 0.5 * arc) * trem;
      L[i] += v * 0.92;
      R[i] += v * 1.08;
    }
  }
  // Distant metallic crash at frame 1050 (35.0 s) as the Harvester hits rock.
  {
    const t0 = frameSec(1050);
    const dur = 2.4;
    const start = Math.floor(t0 * SR);
    const end = Math.min(SAMPLES, Math.ceil((t0 + dur) * SR));
    const partials = [68, 104, 171, 263, 398];
    let lp = 0;
    for (let i = start; i < end; i++) {
      const t = (i - t0 * SR) / SR;
      let v = 0;
      for (let p = 0; p < partials.length; p++) {
        v += Math.sin(TAU * partials[p] * t) * Math.exp(-(1.4 + p * 0.9) * t) * (0.5 / (p + 1));
      }
      lp += 0.09 * (noise() - lp);
      v = v * 0.55 + lp * 2.2 * Math.exp(-3.2 * t);
      L[i] += v * 0.85;
      R[i] += v * 1.15;
    }
  }
}

// ---------- frame 1170 (39.0 s): landing thud + dust whoosh ----------
function renderLanding() {
  const T = frameSec(1170);
  {
    const dur = 0.9;
    const start = Math.floor(T * SR);
    const end = Math.min(SAMPLES, Math.ceil((T + dur) * SR));
    let lp = 0;
    for (let i = start; i < end; i++) {
      const t = (i - T * SR) / SR;
      const phase = TAU * (34 * t + 61 * 0.09 * (1 - Math.exp(-t / 0.09)));
      lp += 0.2 * (noise() - lp);
      const v = Math.sin(phase) * Math.exp(-5.5 * t) * 0.95 + lp * 2.0 * Math.exp(-9 * t);
      L[i] += v;
      R[i] += v;
    }
  }
  // Dust whoosh bloom.
  {
    const t0 = T + 0.06;
    const dur = 1.0;
    const start = Math.floor(t0 * SR);
    const end = Math.min(SAMPLES, Math.ceil((t0 + dur) * SR));
    let lp = 0;
    for (let i = start; i < end; i++) {
      const t = (i - t0 * SR) / SR;
      const p = t / dur;
      lp += (0.06 + 0.18 * p) * (noise() - lp);
      const env = Math.sin(Math.PI * Math.min(1, p * 1.1));
      const v = lp * 1.6 * env;
      L[i] += v * 0.8;
      R[i] += v * 1.2;
    }
  }
}

// ---------- frame 1260 (42.0 s): ascending power-grid chime ----------
function renderSpireChime() {
  const T = frameSec(1260);
  const notes = [523.25, 783.99, 1046.5, 1318.5, 1568.0]; // C5 G5 C6 E6 G6
  for (let k = 0; k < notes.length; k++) {
    const t0 = T + k * 0.14;
    const f = notes[k];
    const dur = 3.6;
    const start = Math.floor(t0 * SR);
    const end = Math.min(SAMPLES, Math.ceil((t0 + dur) * SR));
    for (let i = start; i < end; i++) {
      const t = (i - t0 * SR) / SR;
      const attack = Math.min(1, t / 0.008);
      const v =
        (Math.sin(TAU * f * t) * 0.5 +
          Math.sin(TAU * f * 2.01 * t) * 0.18 +
          Math.sin(TAU * f * 3.02 * t) * 0.08) *
        Math.exp(-1.5 * t) *
        attack *
        0.11;
      const pan = (k - 2) * 0.18;
      const ang = ((pan + 1) * Math.PI) / 4;
      L[i] += v * Math.cos(ang);
      R[i] += v * Math.sin(ang);
    }
  }
  // Wide shimmer pad underneath the ignition.
  {
    const t0 = T + 0.05;
    const start = Math.floor(t0 * SR);
    const end = SAMPLES;
    for (let i = start; i < end; i++) {
      const t = (i - t0 * SR) / SR;
      const env = Math.min(1, t / 0.9) * Math.max(0, 1 - t / 6.0) * 0.09;
      const v =
        Math.sin(TAU * 261.63 * t) * 0.4 +
        Math.sin(TAU * 392.0 * t) * 0.3 +
        Math.sin(TAU * 523.25 * t) * 0.2;
      L[i] += v * env * (1 + 0.06 * Math.sin(TAU * 0.25 * t));
      R[i] += v * env * (1 - 0.06 * Math.sin(TAU * 0.25 * t));
    }
  }
}

// ---------- multi-pass processing ----------
function processInstruments() {
  // Sub-bass: 2-pole LP at ~480 Hz + tanh warmth, center pan.
  {
    let lp = 0;
    let bp = 0;
    const f = 2 * Math.sin((Math.PI * 480) / SR);
    const q = 0.85;
    for (let i = 0; i < SAMPLES; i++) {
      lp += f * bp;
      bp += f * (subBuf[i] - lp - q * bp);
      const v = soft(lp * 1.9) * 0.6;
      L[i] += v;
      R[i] += v;
    }
  }
  // Pluck chords: direct blend (stereo chorus already baked into the pan).
  for (let i = 0; i < SAMPLES; i++) {
    L[i] += pluckL[i];
    R[i] += pluckR[i];
  }
  // Finale pads: gentle stereo widening (Haas-ish 0.4 ms offset).
  const haas = Math.round(0.0004 * SR);
  for (let i = 0; i < SAMPLES; i++) {
    L[i] += padBuf[i] * 0.92 + (i >= haas ? padBuf[i - haas] : 0) * 0.12;
    R[i] += padBuf[i] * 0.92;
  }
  // Melody: dotted-eighth echo with a wide stereo tail.
  {
    const delay = Math.round(BEAT * 0.75 * SR);
    const echo = new Float64Array(SAMPLES);
    for (let i = 0; i < SAMPLES; i++) {
      const prev = i - delay >= 0 ? echo[i - delay] : 0;
      echo[i] = melodyBuf[i] + prev * 0.36;
      L[i] += melodyBuf[i] * 0.95 + (i >= 260 ? echo[i - 260] : 0) * 0.24;
      R[i] += melodyBuf[i] * 0.95 + echo[i] * 0.2;
    }
  }
}

// ---------- master chain + WAV writing ----------
function masterAndWrite() {
  let peak = 0;
  for (let i = 0; i < SAMPLES; i++) {
    L[i] = soft(L[i] * 0.85);
    R[i] = soft(R[i] * 0.85);
    const a = Math.abs(L[i]);
    const b = Math.abs(R[i]);
    if (a > peak) peak = a;
    if (b > peak) peak = b;
  }
  const norm = peak > 0 ? Math.min(1, 0.94 / peak) : 1;

  const fadeIn = Math.floor(0.03 * SR);
  const fadeOut = Math.floor(0.45 * SR);
  const dataBytes = SAMPLES * 2 * 2;
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write('RIFF', 0, 'ascii');
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8, 'ascii');
  buf.write('fmt ', 12, 'ascii');
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36, 'ascii');
  buf.writeUInt32LE(dataBytes, 40);

  let off = 44;
  for (let i = 0; i < SAMPLES; i++) {
    let g = 1;
    if (i < fadeIn) g = i / fadeIn;
    if (i > SAMPLES - fadeOut) g = (SAMPLES - i) / fadeOut;
    const l = Math.max(-1, Math.min(1, L[i] * norm * g));
    const r = Math.max(-1, Math.min(1, R[i] * norm * g));
    buf.writeInt16LE((l * 32767) | 0, off);
    buf.writeInt16LE((r * 32767) | 0, off + 2);
    off += 4;
  }

  mkdirSync(dirname(OUT_PATH), { recursive: true });
  writeFileSync(OUT_PATH, buf);
  return { bytes: 44 + dataBytes, peak, norm };
}

renderChords();
renderMelody();
renderKick();
renderClap();
renderHats();
renderSub();
renderFinale();
renderReactorIgnition();
renderHarvesterAmbush();
renderLaserAndMagma();
renderHarpoon();
renderBoltShearAndSpool();
renderClimax();
renderLanding();
renderSpireChime();
processInstruments();
const { bytes, peak, norm } = masterAndWrite();

console.log('solar-convoy-mix.wav written:', OUT_PATH);
console.log(`  ${DURATION.toFixed(1)}s - ${SR} Hz - 16-bit stereo - ${(bytes / 1024 / 1024).toFixed(2)} MB`);
console.log(`  peak=${peak.toFixed(3)} normalize=${norm.toFixed(3)}`);
