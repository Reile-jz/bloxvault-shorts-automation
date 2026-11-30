#!/usr/bin/env node
/**
 * Deterministic audio generator for "low-poly-canyon-run".
 *
 * Zero dependencies: pure Node.js (`node:fs`, `node:buffer`, `node:path`).
 * Output: public/audio/lowpoly-run-mix.wav — 24.0 s, 44.1 kHz, 16-bit stereo.
 *
 * All noise comes from a seeded xorshift32 PRNG (no Math.random), all pitch
 * sweeps use analytically integrated phase — byte-identical on every run.
 *
 * Musical arrangement (122 BPM, F minor: Fm -> Db -> Ab -> Eb 4-bar loop):
 *   rhodes/pluck  detuned sine + 0.3*sin(2w) + 0.1*sin(3w), decay exp(-7.2t),
 *                 stereo chorus panning (+/-0.28), syncopated groove + melody
 *   kick          pitch-swept 135 -> 46 Hz over 85 ms, beats 1 & 3 + bounce
 *   clap          bandpassed noise 1.3-3.5 kHz on beats 2 & 4
 *   hats          shuffled 16th notes with swing
 *   sub-bass      warm LP triangle/sine following F1, Db1, Ab1, Eb1
 *
 * Frame-synced SFX (30 fps => 1 frame = 1/30 s):
 *   frame 12  (0.4 s)     turbine power-up sweep + warm synth chime
 *   frames 165/290/410    Doppler air-whoosh boulder passes (5.5/9.667/13.667 s)
 *   frame 450 (15.0 s)    sub-bass drop + plasma thruster roar (15.0-19.5 s)
 *   frame 600 (20.0 s)    landing thud + warm chord resolve to 24.0 s
 */
import { Buffer } from 'node:buffer';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const OUT_PATH = join(scriptDir, '..', 'public', 'audio', 'lowpoly-run-mix.wav');

const SR = 44100;
const DURATION = 24.0;
const SAMPLES = Math.round(SR * DURATION); // 1058400
const GROOVE_END = 20.0; // drums/groove hand over to the resolve here
const TAU = Math.PI * 2;

const BPM = 122;
const BEAT = 60 / BPM; // 0.4918 s
const BAR = BEAT * 4; // 1.9672 s
const SIXTEENTH = BEAT / 4;

const L = new Float64Array(SAMPLES);
const R = new Float64Array(SAMPLES);
const pluckL = new Float64Array(SAMPLES);
const pluckR = new Float64Array(SAMPLES);
const melodyBuf = new Float64Array(SAMPLES);
const subBuf = new Float64Array(SAMPLES);

// ---------- deterministic noise (xorshift32) ----------
let prng = 0x2545f491 | 0;
function noise() {
  prng ^= prng << 13;
  prng |= 0;
  prng ^= prng >>> 17;
  prng ^= prng << 5;
  prng |= 0;
  return ((prng >>> 0) / 2147483648) - 1; // [-1, 1)
}

const soft = (x) => Math.tanh(x);
const saw = (phase) => 2 * (phase - Math.floor(phase)) - 1;
const frameSec = (f) => f / 30;

function grooveGain(t) {
  if (t >= GROOVE_END) return 0;
  if (t > GROOVE_END - 0.8) return (GROOVE_END - t) / 0.8;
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

// Syncopated pluck rhythm on the 16th grid (steps per bar).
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
        const f = chord[v] * (v === 0 ? 0.5 : 1); // add a soft octave-down root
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
            const g = pluckVoice(ff, t, 7.2) * 0.11 * accent * grooveGain(ts + t);
            pluckL[i] += g * gl;
            pluckR[i] += g * gr;
          }
        }
      }
    }
  }
}

// ---------- catchy F-minor pentatonic pluck melody ----------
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
const midiHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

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
      const phase = TAU * (46 * t + (89 * 0.062) * (1 - Math.exp(-t / 0.062)));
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
    // Syncopated bounce: "and" of 2 every bar, "and" of 4 every 2nd bar.
    kick(t0 + 1.5 * BEAT, 0.36);
    if (bar % 2 === 1) kick(t0 + 3.5 * BEAT, 0.4);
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
    for (let i = start; i < end; i++) {
      const t = (i - t0 * SR) / SR;
      if (t < 0) continue;
      const x = noise();
      lpA += 0.48 * (x - lpA); // ~3.5 kHz top edge
      lpB += 0.15 * (x - lpB); // ~1.3 kHz low edge
      const band = lpA - lpB;
      const env = Math.min(1, t / 0.002) * Math.exp(-12 * t);
      const v = band * env * 0.42 * grooveGain(t0 + t);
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
    const g = groove[n % 16] * 0.13;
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
      const tri = 2 * Math.abs(2 * ((f * t) % 1) - 1) - 1; // triangle
      subBuf[i] += (tri * 0.6 + Math.sin(TAU * f * t) * 0.55) * env * grooveGain(t0 + t);
    }
  }
}

// ---------- frame 12 (0.4 s): turbine ignition + warm chime ----------
function renderTurbineAndChime() {
  const T = frameSec(12);
  // Turbine power-up: rising filtered noise + rising core tone, 1.4 s.
  {
    const dur = 1.4;
    const start = Math.floor(T * SR);
    const end = Math.min(SAMPLES, Math.ceil((T + dur) * SR));
    let lp = 0;
    for (let i = start; i < end; i++) {
      const t = (i - start) / SR;
      const p = t / dur;
      lp += (0.06 + 0.3 * p) * (noise() - lp);
      // Core tone rises 70 -> 320 Hz.
      const f = 70 + 250 * p * p;
      const v = (lp * 2.4 + Math.sin(TAU * f * t) * 0.22) * (0.1 + 0.55 * p);
      const fade = t > dur - 0.2 ? (dur - t) / 0.2 : 1;
      L[i] += v * 0.9 * fade;
      R[i] += v * 1.1 * fade;
    }
  }
  // Warm synth chime (F-major-ish bell over F5).
  const chime = [
    [698.46, 0.09, 4.5],
    [1046.5, 0.05, 5.5],
    [1396.9, 0.028, 6.5],
  ];
  for (const [f, g, dec] of chime) {
    const start = Math.floor((T + 0.35) * SR);
    const end = Math.min(SAMPLES, Math.ceil((T + 1.6) * SR));
    for (let i = start; i < end; i++) {
      const t = (i - (T + 0.35) * SR) / SR;
      const v = pluckVoice(f, t, dec * 0.55) * g * 2.2;
      L[i] += v * 0.95;
      R[i] += v * 1.05;
    }
  }
}

// ---------- frames 165/290/410: Doppler air-whoosh passes ----------
function renderWhooshes() {
  const pans = [-0.6, 0.6, -0.6]; // alternate pass direction
  for (let k = 0; k < 3; k++) {
    const T = frameSec([165, 290, 410][k]);
    const dur = 0.62;
    const start = Math.floor(T * SR);
    const end = Math.min(SAMPLES, Math.ceil((T + dur) * SR));
    let lp = 0;
    let bp = 0;
    for (let i = start; i < end; i++) {
      const t = (i - start) / SR;
      const p = t / dur;
      // Doppler: band center sweeps down as the boulder passes.
      const fc = 1800 * Math.pow(0.35, p);
      const fcoef = Math.min(0.9, 2 * Math.sin((Math.PI * fc) / SR));
      const x = noise();
      lp += fcoef * (x - lp);
      bp += fcoef * (lp - bp);
      const env = Math.sin(Math.PI * Math.pow(p, 0.8)) * 0.55;
      const ang = ((pans[k] * (1 - 2 * p) + 1) * Math.PI) / 4; // pan sweeps through
      const v = (bp + lp * 0.3) * env * 0.85;
      L[i] += v * Math.cos(ang);
      R[i] += v * Math.sin(ang);
    }
  }
}

// ---------- frame 450 (15.0 s): sub drop + thruster roar 15.0-19.5 s ----------
function renderNitro() {
  const T = frameSec(450);
  // Deep sub-bass drop.
  {
    const start = Math.floor(T * SR);
    const end = Math.min(SAMPLES, Math.ceil((T + 2.4) * SR));
    for (let i = start; i < end; i++) {
      const t = (i - T * SR) / SR;
      const r = 55 * Math.pow(25 / 55, Math.min(1, t / 1.8));
      let phase = TAU * r * t; // near-swept; short enough to stay clean
      const v = Math.sin(phase) * Math.exp(-1.1 * t) * 0.9;
      L[i] += v;
      R[i] += v;
    }
  }
  // Rising plasma thruster roar, 15.0-19.5 s.
  {
    const dur = 4.5;
    const start = Math.floor(T * SR);
    const end = Math.min(SAMPLES, Math.ceil((T + dur) * SR));
    let lp = 0;
    for (let i = start; i < end; i++) {
      const t = (i - start) / SR;
      const p = t / dur;
      lp += (0.08 + 0.34 * p) * (noise() - lp);
      const f = 90 + 260 * p * p + 22 * Math.sin(TAU * 3.1 * t);
      const trem = 0.8 + 0.2 * Math.sin(TAU * (5 + 9 * p) * t);
      const env = (0.16 + 0.5 * p) * trem;
      const v = (lp * 2.1 + soft(saw(TAU * f * t) * 1.1) * 0.24) * env;
      L[i] += v * 0.92;
      R[i] += v * 1.08;
    }
  }
}

// ---------- frame 600 (20.0 s): landing thud + warm chord resolve ----------
function renderLandingAndResolve() {
  const T = frameSec(600);
  // Clean desert landing thud (sweep 95 -> 34 Hz).
  {
    const start = Math.floor(T * SR);
    const end = Math.min(SAMPLES, Math.ceil((T + 0.8) * SR));
    let lp = 0;
    for (let i = start; i < end; i++) {
      const t = (i - T * SR) / SR;
      const phase = TAU * (34 * t + (61 * 0.09) * (1 - Math.exp(-t / 0.09)));
      lp += 0.2 * (noise() - lp);
      const v = (Math.sin(phase) * Math.exp(-6 * t) * 0.95 + lp * 2.2 * Math.exp(-9 * t));
      L[i] += v;
      R[i] += v;
    }
  }
  // Dust patter right after touchdown.
  {
    let lp = 0;
    const start = Math.floor((T + 0.05) * SR);
    const end = Math.min(SAMPLES, Math.ceil((T + 0.9) * SR));
    for (let i = start; i < end; i++) {
      const t = (i - (T + 0.05) * SR) / SR;
      lp += 0.4 * (noise() - lp);
      const v = (noise() - lp * 0.5) * Math.exp(-5 * t) * 0.12;
      L[i] += v * 0.9;
      R[i] += v * 1.1;
    }
  }
  // Warm Fm resolve: sustained rhodes chord swelling to the very end.
  {
    const chord = [174.61, 220.0, 261.63, 349.23]; // F3 A3 C4 F4 (warm Fm add)
    const start = Math.floor((T + 0.12) * SR);
    for (let i = start; i < SAMPLES; i++) {
      const t = (i - start) / SR;
      const attack = Math.min(1, t / 0.5);
      const swell = 0.8 + 0.2 * Math.sin(TAU * 0.45 * t);
      let v = 0;
      for (let k = 0; k < chord.length; k++) {
        const ff = chord[k] * (k % 2 === 0 ? 1.002 : 0.998);
        v += pluckVoice(ff, t, 0.55) * (k === 0 ? 0.4 : 0.24);
      }
      v *= 0.16 * attack * swell * Math.max(0, 1 - t / 4.0);
      L[i] += v * (1 + 0.06 * Math.sin(TAU * 0.2 * t));
      R[i] += v * (1 - 0.06 * Math.sin(TAU * 0.2 * t));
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
  // Pluck chords: gentle chorus shimmer already in the pan; blend direct.
  for (let i = 0; i < SAMPLES; i++) {
    L[i] += pluckL[i];
    R[i] += pluckR[i];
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
  const fadeOut = Math.floor(0.3 * SR);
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
renderTurbineAndChime();
renderWhooshes();
renderNitro();
renderLandingAndResolve();
processInstruments();
const { bytes, peak, norm } = masterAndWrite();

console.log('lowpoly-run-mix.wav written:', OUT_PATH);
console.log(`  ${DURATION.toFixed(1)}s - ${SR} Hz - 16-bit stereo - ${(bytes / 1024 / 1024).toFixed(2)} MB`);
console.log(`  peak=${peak.toFixed(3)} normalize=${norm.toFixed(3)}`);
