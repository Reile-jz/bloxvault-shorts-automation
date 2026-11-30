#!/usr/bin/env node
/**
 * Deterministic audio generator for "never-trust-the-red-door".
 *
 * Zero dependencies: pure Node.js (`node:fs`, `node:buffer`, `node:path`).
 * Output: public/audio/red-door-mix.wav — 20.0 s, 44.1 kHz, 16-bit stereo PCM.
 *
 * All noise comes from a seeded xorshift32 PRNG (no Math.random), all pitch
 * sweeps use analytically integrated phase, so the file is byte-identical on
 * every run — safe for headless GitHub Actions renders.
 *
 * Timeline sync (30 fps => 1 frame = 1/30 s):
 *   0.0–17.0 s   driving 135 BPM dark synthwave bassline + soft kick + subtle hi-hats
 *   1.0 s  (frame 30)    heavy low-frequency door-slam impact + metallic clang
 *   3.0–10.0 s (frames 90–300)  block-drop downward pitch sweeps every 0.5 s (15 frames)
 *   10.0–13.0 s (frames 300–390) rising tension synth sweep
 *   13.0 s (frame 390)   jump-pad upward whoosh + springy boing
 *   17.0 s (frame 510)   cliffhanger impact sting + tense sub-drone hold to 20.0 s
 */
import { Buffer } from 'node:buffer';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const OUT_PATH = join(scriptDir, '..', 'public', 'audio', 'red-door-mix.wav');

const SR = 44100;
const DURATION = 20.0;
const SAMPLES = Math.round(SR * DURATION); // 882000
const MUSIC_END = 17.0;
const TAU = Math.PI * 2;

const L = new Float64Array(SAMPLES);
const R = new Float64Array(SAMPLES);

// ---------- deterministic noise (xorshift32; replaces Math.random) ----------
let prng = 0x9e3779b9 | 0;
function noise() {
  prng ^= prng << 13;
  prng |= 0;
  prng ^= prng >>> 17;
  prng ^= prng << 5;
  prng |= 0;
  return ((prng >>> 0) / 2147483648) - 1; // [-1, 1)
}

// ---------- tiny DSP helpers ----------
const saw = (phase) => 2 * (phase - Math.floor(phase)) - 1;
const soft = (x) => Math.tanh(x);

// Analytic integral of an exponential pitch sweep f0 -> f1 over `dur` seconds.
function expSweepPhase(t, f0, f1, dur) {
  if (t <= 0) return 0;
  if (t >= dur) t = dur;
  const r = f1 / f0;
  return ((f0 * dur) / Math.log(r)) * (Math.pow(r, t / dur) - 1);
}

// Equal-power stereo add of fn(t) (t = seconds since event start).
function addEvent(startSec, durSec, pan, gain, fn) {
  const start = Math.max(0, Math.floor(startSec * SR));
  const end = Math.min(SAMPLES, Math.ceil((startSec + durSec) * SR));
  const ang = ((pan + 1) * Math.PI) / 4;
  const gl = Math.cos(ang) * gain;
  const gr = Math.sin(ang) * gain;
  for (let i = start; i < end; i++) {
    const t = (i - startSec * SR) / SR;
    if (t < 0) continue;
    const v = fn(t);
    L[i] += v * gl;
    R[i] += v * gr;
  }
}

// Fade the groove out so it hands over cleanly to the cliffhanger sting.
function bedGain(t) {
  if (t >= MUSIC_END) return 0;
  if (t > MUSIC_END - 0.5) return (MUSIC_END - t) / 0.5;
  return 1;
}

// ---------- 0.0-17.0 s: driving 135 BPM dark synthwave bassline ----------
function renderBassline() {
  const BPM = 135;
  const eighth = 60 / BPM / 2;
  const A1 = 55.0;
  const C2 = 65.41;
  const G1 = 49.0;
  const pattern = [
    A1, 0, A1, A1 * 2, 0, A1, A1, G1 * 2,
    C2, 0, C2, C2 * 2, 0, G1, A1, A1 * 2,
  ];
  const noteCount = Math.floor(MUSIC_END / eighth);
  for (let n = 0; n < noteCount; n++) {
    const f = pattern[n % pattern.length];
    if (f === 0) continue;
    const t0 = n * eighth;
    addEvent(t0, eighth * 0.95, 0, 0.34, (t) => {
      const env = Math.min(1, t / 0.004) * Math.exp(-3.2 * t);
      const body = soft(saw(f * t) * 1.6) * 0.8 + Math.sin(TAU * (f / 2) * t) * 0.5;
      return body * env * bedGain(t0 + t);
    });
  }
}

// Soft kick on every beat keeps the groove driving.
function renderKick() {
  const beat = 60 / 135;
  for (let b = 0; b * beat < MUSIC_END; b++) {
    const t0 = b * beat;
    addEvent(t0, 0.32, 0, 0.5, (t) => {
      // f(t) = 38 + 75*exp(-21t); phase integrated analytically
      const phase = TAU * (38 * t + (75 / 21) * (1 - Math.exp(-21 * t)));
      return Math.sin(phase) * Math.exp(-8.5 * t) * bedGain(t0 + t);
    });
  }
}

// Subtle hi-hat pulse on the eighths (offbeats accented, alternating pan).
function renderHats() {
  const eighth = 60 / 135 / 2;
  for (let n = 0; n * eighth < MUSIC_END - 0.05; n++) {
    const t0 = n * eighth;
    const offbeat = n % 2 === 1;
    const pan = offbeat ? 0.22 : -0.18;
    const g = offbeat ? 0.11 : 0.065;
    let lp = 0;
    addEvent(t0, 0.07, pan, g, (t) => {
      const x = noise();
      lp += 0.22 * (x - lp);
      return (x - lp) * Math.exp(-55 * t) * bedGain(t0 + t);
    });
  }
}

// ---------- frame 30 (1.0 s): door-slam impact + metallic clang ----------
function renderDoorSlam() {
  const T = 1.0;
  // Sub thud sweeping 55 -> 28 Hz (linear sweep, integrated phase)
  addEvent(T, 0.5, 0, 0.95, (t) => {
    const tc = Math.min(t, 0.35);
    const phase = TAU * (55 * tc - (27 / (2 * 0.35)) * tc * tc + 28 * Math.max(0, t - 0.35));
    return Math.sin(phase) * Math.exp(-5 * t);
  });
  // Low rumble tail
  {
    let lp = 0;
    addEvent(T, 0.7, 0, 0.5, (t) => {
      lp += 0.07 * (noise() - lp);
      return lp * 3.2 * Math.exp(-7 * t);
    });
  }
  // Metallic clang: inharmonic partials with a slow wobble
  const partials = [
    [612, 0.16, 5.5],
    [934, 0.12, 6.5],
    [1417, 0.09, 7.5],
    [2174, 0.06, 9.0],
    [2905, 0.04, 10.5],
  ];
  for (let i = 0; i < partials.length; i++) {
    const [f, g, dec] = partials[i];
    addEvent(T + 0.005, 1.2, 0.32, g, (t) => {
      const wob = 1 + 0.003 * Math.sin(TAU * 3.7 * t + i);
      return Math.sin(TAU * f * wob * t) * Math.exp(-dec * t) * Math.min(1, t / 0.002);
    });
  }
}

// ---------- frames 90-300 (3.0-10.0 s): block-drop pitch sweeps, every 15 frames ----------
function renderTileSweeps() {
  for (let k = 0; k < 14; k++) {
    const t0 = 3.0 + k * 0.5; // frames 90, 105, ... 285
    const pan = k % 2 === 0 ? -0.45 : 0.45;
    addEvent(t0, 0.26, pan, 0.16, (t) => {
      const phase = TAU * expSweepPhase(t, 720, 170, 0.24);
      return soft(saw(phase) * 1.4) * Math.min(1, t / 0.004) * Math.exp(-4.5 * t);
    });
    // Impact thud as the block disappears into the lava
    addEvent(t0 + 0.22, 0.2, pan * 0.5, 0.22, (t) => {
      const tc = Math.min(t, 0.12);
      const phase = TAU * (80 * tc - (35 / (2 * 0.12)) * tc * tc + 45 * Math.max(0, t - 0.12));
      return Math.sin(phase) * Math.exp(-9 * t);
    });
  }
}

// ---------- frames 300-390 (10.0-13.0 s): rising tension sweep ----------
function renderTensionRiser() {
  const t0 = 10.0;
  const dur = 3.0;
  const start = Math.floor(t0 * SR);
  const end = Math.floor((t0 + dur) * SR);
  let lp = 0;
  for (let i = start; i < end; i++) {
    const t = (i - start) / SR;
    const p = t / dur;
    // f(t) = 150 * 2^(2.1p); analytic phase integral
    const phase =
      TAU * ((150 * dur) / (2.1 * Math.LN2)) * (Math.pow(2, 2.1 * p) - 1);
    const body =
      soft(saw(phase) * 1.3) * 0.7 +
      soft(saw(phase + 0.13) * 1.3) * 0.7 +
      Math.sin(phase / 2) * 0.35;
    const trem = 0.78 + 0.22 * Math.sin(TAU * (2.5 + 5 * p) * t);
    const env = (0.05 + 0.2 * p * p) * trem;
    lp += 0.12 * (noise() - lp);
    const v = body * env + lp * (0.05 + 0.12 * p * p);
    L[i] += v;
    R[i] += v;
  }
}

// ---------- frame 390 (13.0 s): jump-pad whoosh + boing ----------
function renderJumpPad() {
  const T = 13.0;
  // Airy whoosh sweeping left -> right
  {
    const start = Math.floor(T * SR);
    const end = Math.floor((T + 0.45) * SR);
    let lp = 0;
    for (let i = start; i < end; i++) {
      const t = (i - start) / SR;
      const p = t / 0.45;
      lp += 0.18 * (noise() - lp);
      const hp = noise() - lp;
      const env = Math.min(1, t / 0.03) * Math.exp(-4.5 * t);
      const pan = -0.5 + p;
      const ang = ((pan + 1) * Math.PI) / 4;
      const v = (hp * 0.5 + lp * 0.9) * env * 0.5;
      L[i] += v * Math.cos(ang);
      R[i] += v * Math.sin(ang);
    }
  }
  // Springy boing (incremental phase for the wobble)
  {
    const start = Math.floor(T * SR);
    const end = Math.floor((T + 0.65) * SR);
    let phase = 0;
    for (let i = start; i < end; i++) {
      const t = (i - start) / SR;
      const p = Math.min(1, t / 0.55);
      const f = 170 + 720 * p + 60 * Math.sin(TAU * 8.5 * t) * (1 - p);
      phase += (TAU * f) / SR;
      const env = Math.min(1, t / 0.006) * Math.exp(-3.4 * t);
      const v = Math.sin(phase) * env * 0.3;
      L[i] += v * 0.92;
      R[i] += v * 1.08;
    }
  }
}

// ---------- frame 510 (17.0 s): cliffhanger sting + sub-drone hold ----------
function renderStingAndDrone() {
  const T = 17.0;
  // Big boom sweeping 52 -> 22 Hz
  addEvent(T, 1.6, 0, 1.0, (t) => {
    const phase = TAU * expSweepPhase(t, 52, 22, 1.4);
    return Math.sin(phase) * Math.exp(-2.1 * t);
  });
  // Crash burst
  {
    let lp = 0;
    addEvent(T, 1.4, 0.1, 0.34, (t) => {
      lp += 0.3 * (noise() - lp);
      return (noise() - lp * 0.4) * Math.exp(-2.8 * t) * 0.9;
    });
  }
  // Dissonant minor-second cluster (natural 13 Hz beating)
  const cluster = [220, 233.08, 110];
  for (let i = 0; i < cluster.length; i++) {
    const f = cluster[i];
    addEvent(T + 0.01, 1.8, i === 2 ? 0 : i === 0 ? -0.3 : 0.3, 0.1, (t) => {
      return soft(saw(f * t) * 1.2) * Math.min(1, t / 0.02) * Math.exp(-1.7 * t);
    });
  }
  // Tense sub-drone hold to the very end
  {
    const start = Math.floor((T + 0.12) * SR);
    for (let i = start; i < SAMPLES; i++) {
      const t = (i - start) / SR;
      const wobble = 0.72 + 0.28 * Math.sin(TAU * 0.6 * t);
      const attack = Math.min(1, t / 0.25);
      const v =
        (Math.sin(TAU * 41 * t) * 0.5 +
          Math.sin(TAU * 45.5 * t) * 0.45 +
          Math.sin(TAU * 82 * t) * 0.22) *
        0.24 *
        wobble *
        attack;
      L[i] += v;
      R[i] += v;
    }
  }
  // Heartbeat kicks under the drone
  for (let k = 0; k < 3; k++) {
    const t0 = 17.6 + k * 0.9;
    addEvent(t0, 0.35, 0, 0.34, (t) => {
      const phase = TAU * (36 * t + (55 / 20) * (1 - Math.exp(-20 * t)));
      return Math.sin(phase) * Math.exp(-7 * t);
    });
  }
}

// ---------- master chain + WAV writing ----------
function masterAndWrite() {
  // Soft-clip, track the peak
  let peak = 0;
  for (let i = 0; i < SAMPLES; i++) {
    L[i] = soft(L[i] * 1.25);
    R[i] = soft(R[i] * 1.25);
    const a = Math.abs(L[i]);
    const b = Math.abs(R[i]);
    if (a > peak) peak = a;
    if (b > peak) peak = b;
  }
  const norm = peak > 0 ? Math.min(1, 0.94 / peak) : 1;

  const fadeIn = Math.floor(0.03 * SR);
  const fadeOut = Math.floor(0.25 * SR);
  const dataBytes = SAMPLES * 2 * 2;
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write('RIFF', 0, 'ascii');
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8, 'ascii');
  buf.write('fmt ', 12, 'ascii');
  buf.writeUInt32LE(16, 16); // fmt chunk size
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(2, 22); // stereo
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28); // byte rate
  buf.writeUInt16LE(4, 32); // block align
  buf.writeUInt16LE(16, 34); // bits per sample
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

renderBassline();
renderKick();
renderHats();
renderDoorSlam();
renderTileSweeps();
renderTensionRiser();
renderJumpPad();
renderStingAndDrone();
const { bytes, peak, norm } = masterAndWrite();

console.log('red-door-mix.wav written:', OUT_PATH);
console.log(`  ${DURATION.toFixed(1)}s - ${SR} Hz - 16-bit stereo - ${(bytes / 1024 / 1024).toFixed(2)} MB`);
console.log(`  peak=${peak.toFixed(3)} normalize=${norm.toFixed(3)}`);
