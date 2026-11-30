#!/usr/bin/env node
/**
 * Deterministic audio generator for "last-train-at-3am".
 *
 * Zero dependencies: pure Node.js (`node:fs`, `node:buffer`, `node:path`).
 * Output: public/audio/subway-3am-mix.wav — 22.0 s, 44.1 kHz, 16-bit stereo PCM.
 *
 * All noise comes from a seeded xorshift32 PRNG (no Math.random), all pitch
 * sweeps use analytically integrated phase, so the file is byte-identical on
 * every run — safe for headless GitHub Actions renders.
 *
 * Musical arrangement (128 BPM, A minor, Am -> F -> Dm -> E7 4-bar loop):
 *   kick      pitch-swept sine 145 -> 46 Hz over 90 ms + crisp click, 4-on-floor
 *             with syncopated phonk bounce
 *   snare     bandpassed noise (1.2-3.5 kHz) + 190 Hz body on beats 2 & 4
 *   hats      crisp 16th notes with velocity groove accents
 *   sub-bass  LP-filtered saturated saw/triangle following A1/F1/D1/E1
 *   pads      detuned saw chords panned +/-0.25 through a sweeping resonant
 *             low-pass (400 -> 2200 Hz)
 *   lead      memorable minor-key hook with dotted-eighth echo
 *
 * Frame-synced SFX (30 fps => 1 frame = 1/30 s):
 *   frame 15  (0.5 s)        digital train-clock chime + crimson alarm pulse
 *   frames 260/285/310       three heavy metallic glass-knock impacts
 *                            (8.667 / 9.5 / 10.333 s)
 *   frames 320-360 (10.667-12.0 s)  tension sub-riser into the chase
 *   frame 540 (18.0 s)       pneumatic door slam + sub-bass drop, then an
 *                            eerie ambient pad holds to 22.0 s
 */
import { Buffer } from 'node:buffer';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const OUT_PATH = join(scriptDir, '..', 'public', 'audio', 'subway-3am-mix.wav');

const SR = 44100;
const DURATION = 22.0;
const SAMPLES = Math.round(SR * DURATION); // 970200
const MUSIC_END = 18.0; // groove cuts exactly here (frame 540)
const TAU = Math.PI * 2;

const BPM = 128;
const BEAT = 60 / BPM; // 0.46875 s
const BAR = BEAT * 4; // 1.875 s
const SIXTEENTH = BEAT / 4; // 0.1171875 s

const L = new Float64Array(SAMPLES);
const R = new Float64Array(SAMPLES);

// Scratch buffers for the multi-pass instruments.
const padL = new Float64Array(SAMPLES);
const padR = new Float64Array(SAMPLES);
const bassBuf = new Float64Array(SAMPLES);
const leadBuf = new Float64Array(SAMPLES);

// ---------- deterministic noise (xorshift32; replaces Math.random) ----------
let prng = 0x5deece66d | 0;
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

// Frame -> seconds (30 fps).
const frameSec = (f) => f / 30;

// Fade the groove out so it hands over cleanly to the door slam.
function bedGain(t) {
  if (t >= MUSIC_END) return 0;
  if (t > MUSIC_END - 0.4) return (MUSIC_END - t) / 0.4;
  return 1;
}

// ---------- kick: pitch-swept sine 145 -> 46 Hz over 90 ms + click ----------
function renderKick() {
  const kick = (t0, gain) => {
    const start = Math.max(0, Math.floor(t0 * SR));
    const end = Math.min(SAMPLES, Math.ceil((t0 + 0.34) * SR));
    for (let i = start; i < end; i++) {
      const t = (i - t0 * SR) / SR;
      if (t < 0) continue;
      // f(t) = 46 + 99*exp(-t/0.055) reaches 46 Hz ~90 ms in; analytic phase.
      const phase = TAU * (46 * t + (99 * 0.055) * (1 - Math.exp(-t / 0.055)));
      const body = Math.sin(phase) * Math.exp(-7 * t);
      // Crisp transient click (bandpassed noise burst).
      const click = noise() * Math.exp(-260 * t) * 0.35;
      const v = (body + click) * gain * bedGain(t0 + t);
      L[i] += v;
      R[i] += v;
    }
  };
  for (let b = 0; b * BEAT < MUSIC_END; b++) {
    const t0 = b * BEAT;
    kick(t0, 0.62);
    // Syncopated phonk bounce: extra kick on the "and" of beat 4 every 2nd bar.
    const barIdx = Math.floor(t0 / BAR);
    if (barIdx % 2 === 1) kick(t0 + BEAT * 0.75, 0.4);
  }
}

// ---------- snare/clap: bandpassed noise + 190 Hz body on beats 2 & 4 ----------
function renderSnare() {
  for (let b = 0; b * BEAT < MUSIC_END; b++) {
    if (b % 2 !== 1) continue; // beats 2 and 4
    const t0 = b * BEAT;
    const start = Math.max(0, Math.floor(t0 * SR));
    const end = Math.min(SAMPLES, Math.ceil((t0 + 0.3) * SR));
    let lpA = 0;
    let lpB = 0;
    for (let i = start; i < end; i++) {
      const t = (i - t0 * SR) / SR;
      if (t < 0) continue;
      const x = noise();
      lpA += 0.5 * (x - lpA); // high edge ~3.5 kHz
      lpB += 0.16 * (x - lpB); // low edge ~1.15 kHz
      const band = lpA - lpB;
      const body = Math.sin(TAU * 190 * t) * Math.exp(-18 * t);
      const env = Math.min(1, t / 0.002) * Math.exp(-11 * t);
      const v = (band * 0.55 + body * 0.5) * env * 0.5 * bedGain(t0 + t);
      L[i] += v * 1.02;
      R[i] += v * 0.98;
    }
  }
}

// ---------- crisp 16th hats with velocity groove ----------
function renderHats() {
  const groove = [0.95, 0.38, 0.62, 0.45, 0.85, 0.38, 0.7, 0.5, 0.95, 0.38, 0.62, 0.45, 0.85, 0.4, 0.75, 0.55];
  const swing = SIXTEENTH * 0.16;
  for (let n = 0; n * SIXTEENTH < MUSIC_END - 0.05; n++) {
    const t0 = n * SIXTEENTH + (n % 2 === 1 ? swing : 0);
    const g = groove[n % 16] * 0.14;
    const pan = n % 4 === 0 ? -0.2 : n % 4 === 2 ? 0.2 : (n % 2 === 1 ? 0.12 : -0.12);
    const start = Math.max(0, Math.floor(t0 * SR));
    const end = Math.min(SAMPLES, Math.ceil((t0 + 0.08) * SR));
    let lp = 0;
    const ang = ((pan + 1) * Math.PI) / 4;
    const gl = Math.cos(ang) * g;
    const gr = Math.sin(ang) * g;
    for (let i = start; i < end; i++) {
      const t = (i - t0 * SR) / SR;
      if (t < 0) continue;
      const x = noise();
      lp += 0.72 * (x - lp); // open the top end
      const v = (x - lp * 0.35) * Math.exp(-68 * t) * bedGain(t0 + t);
      L[i] += v * gl;
      R[i] += v * gr;
    }
  }
}

// ---------- warm sub-bass + rolling bassline (A1/F1/D1/E1) ----------
const BASS_ROOTS = [55.0, 43.65, 36.71, 41.2]; // A1, F1, D1, E1
function renderBass() {
  const eighth = BEAT / 2;
  for (let n = 0; n * eighth < MUSIC_END; n++) {
    const t0 = n * eighth;
    const barIdx = Math.floor(t0 / BAR);
    const root = BASS_ROOTS[barIdx % 4];
    // Rolling pattern: root, rest, root, octave, rest, root, root, fifth.
    const step = n % 8;
    const f = step === 3 ? root * 2 : step === 7 ? root * 1.5 : step === 1 || step === 4 ? 0 : root;
    if (f === 0) continue;
    const dur = eighth * 0.92;
    const start = Math.max(0, Math.floor(t0 * SR));
    const end = Math.min(SAMPLES, Math.ceil((t0 + dur) * SR));
    for (let i = start; i < end; i++) {
      const t = (i - t0 * SR) / SR;
      if (t < 0) continue;
      const env = Math.min(1, t / 0.004) * Math.exp(-3.4 * t);
      const body = soft(saw(f * t) * 1.7) * 0.75 + Math.sin(TAU * f * t) * 0.55;
      bassBuf[i] += body * env * bedGain(t0 + t);
    }
  }
}

// ---------- detuned stereo pads through a sweeping resonant LP ----------
const PAD_CHORDS = [
  [220.0, 261.63, 329.63], // Am:  A3 C4 E4
  [174.61, 220.0, 261.63], // F:   F3 A3 C4
  [146.83, 174.61, 220.0], // Dm:  D3 F3 A3
  [164.81, 207.65, 246.94], // E7:  E3 G#3 B3
];
function renderPads() {
  const detune = Math.pow(2, 6 / 1200); // +/- 6 cents
  for (let bar = 0; bar * BAR < MUSIC_END; bar++) {
    const t0 = bar * BAR;
    const chord = PAD_CHORDS[bar % 4];
    for (let v = 0; v < chord.length; v++) {
      const f = chord[v];
      for (let d = 0; d < 2; d++) {
        const ff = d === 0 ? f * detune : f / detune;
        const pan = d === 0 ? -0.25 : 0.25;
        const start = Math.max(0, Math.floor(t0 * SR));
        const end = Math.min(SAMPLES, Math.ceil((t0 + BAR + 0.28) * SR));
        const ang = ((pan + 1) * Math.PI) / 4;
        const gl = Math.cos(ang);
        const gr = Math.sin(ang);
        for (let i = start; i < end; i++) {
          const t = (i - t0 * SR) / SR;
          if (t < 0) continue;
          // Attack, sustain, crossfade release into the next chord.
          const env =
            Math.min(1, t / 0.22) *
            (t > BAR ? Math.max(0, 1 - (t - BAR) / 0.28) : 1);
          const wob = 1 + 0.002 * Math.sin(TAU * 0.7 * t + v + d);
          const voice = soft(saw(ff * wob * t) * 1.1) * 0.4 + soft(saw(ff * wob * t + 0.25) * 1.1) * 0.4;
          const g = env * 0.05 * bedGain(t0 + t);
          padL[i] += voice * g * gl;
          padR[i] += voice * g * gr;
        }
      }
    }
  }
}

// ---------- catchy minor-key synth lead hook ----------
// Semitone numbers over one 4-bar loop (64 sixteenths); null = rest.
const HOOK = [
  // bar 1 (Am)
  76, null, 72, null, 69, null, 72, null, 76, null, 79, null, 76, null, 74, 72,
  // bar 2 (F)
  72, null, 69, null, 65, null, 69, null, 72, null, 76, null, 72, null, 71, 69,
  // bar 3 (Dm)
  74, null, 77, null, 74, null, 72, null, 69, null, 74, null, 77, null, 79, null,
  // bar 4 (E7)
  80, null, 79, null, 76, null, 71, null, 68, null, 71, null, 76, null, 79, 80,
];
function renderLead() {
  const total = Math.floor(MUSIC_END / SIXTEENTH);
  for (let n = 0; n < total; n++) {
    const semi = HOOK[n % 64];
    if (semi === null || semi === undefined) continue;
    const f = 440 * Math.pow(2, (semi - 69) / 12);
    const t0 = n * SIXTEENTH;
    const start = Math.max(0, Math.floor(t0 * SR));
    const end = Math.min(SAMPLES, Math.ceil((t0 + 0.3) * SR));
    let phase = 0;
    let phase2 = 0;
    for (let i = start; i < end; i++) {
      const t = (i - t0 * SR) / SR;
      if (t < 0) continue;
      const vib = 1 + 0.004 * Math.sin(TAU * 5.5 * t);
      phase += (TAU * f * vib) / SR;
      phase2 += (TAU * f * 1.0045 * vib) / SR;
      const env = Math.min(1, t / 0.008) * Math.exp(-t / 0.16);
      const voice =
        soft(saw(phase) * 1.2) * 0.45 +
        soft(saw(phase2) * 1.2) * 0.45 +
        Math.sin(phase / 2) * 0.2;
      leadBuf[i] += voice * env * 0.16 * bedGain(t0 + t);
    }
  }
}

// ---------- frame 15 (0.5 s): clock chime + crimson alarm pulse ----------
function renderChimeAndAlarm() {
  const T = frameSec(15);
  // Digital chime: bright bell partials (A5-based).
  const chimePartials = [
    [1760, 0.09, 5.5],
    [2637, 0.05, 7.0],
    [3520, 0.03, 8.5],
  ];
  for (const [f, g, dec] of chimePartials) {
    const start = Math.floor(T * SR);
    const end = Math.min(SAMPLES, Math.ceil((T + 1.0) * SR));
    for (let i = start; i < end; i++) {
      const t = (i - T * SR) / SR;
      const v = Math.sin(TAU * f * t) * g * Math.exp(-dec * t) * Math.min(1, t / 0.002);
      L[i] += v * 0.9;
      R[i] += v * 1.1;
    }
  }
  // Crimson alarm pulse: low two-tone wail with a fast pulse for ~1.3 s.
  {
    const dur = 1.3;
    const start = Math.floor(T * SR);
    const end = Math.min(SAMPLES, Math.ceil((T + dur) * SR));
    let lp = 0;
    for (let i = start; i < end; i++) {
      const t = (i - T * SR) / SR;
      const f = t % 0.5 < 0.25 ? 233.08 : 220.0;
      const pulse = 0.55 + 0.45 * Math.sin(TAU * 7 * t);
      const env = Math.min(1, t / 0.03) * Math.exp(-2.2 * t);
      lp += 0.2 * (noise() - lp);
      const v = (Math.sin(TAU * f * t) * 0.75 + lp * 0.9) * 0.1 * pulse * env;
      L[i] += v * 1.08;
      R[i] += v * 0.92;
    }
  }
}

// ---------- frames 260/285/310: three heavy glass-knock impacts ----------
function renderKnocks() {
  for (const fr of [260, 285, 310]) {
    const T = frameSec(fr);
    // 110 Hz thud with a fast downward tick.
    const start = Math.floor(T * SR);
    const end = Math.min(SAMPLES, Math.ceil((T + 0.45) * SR));
    for (let i = start; i < end; i++) {
      const t = (i - T * SR) / SR;
      const tc = Math.min(t, 0.14);
      const phase = TAU * (110 * tc - (45 / (2 * 0.14)) * tc * tc + 65 * Math.max(0, t - 0.14));
      const v = Math.sin(phase) * Math.exp(-9 * t) * 0.85;
      L[i] += v;
      R[i] += v;
    }
    // Glass resonance: bright inharmonic partials, panned toward the window.
    const glass = [
      [2450, 0.05, 11],
      [3617, 0.035, 13],
      [5233, 0.022, 15],
    ];
    const ang = ((-0.4 + 1) * Math.PI) / 4;
    for (const [f, g, dec] of glass) {
      for (let i = start; i < Math.min(SAMPLES, Math.ceil((T + 0.7) * SR)); i++) {
        const t = (i - T * SR) / SR;
        const wob = 1 + 0.004 * Math.sin(TAU * 6.2 * t + f);
        const v = Math.sin(TAU * f * wob * t) * g * Math.exp(-dec * t) * Math.min(1, t / 0.001);
        L[i] += v * Math.cos(ang);
        R[i] += v * Math.sin(ang);
      }
    }
  }
}

// ---------- frames 320-360 (10.667-12.0 s): tension sub-riser ----------
function renderRiser() {
  const t0 = frameSec(320);
  const dur = frameSec(360) - t0; // 1.3333 s
  const start = Math.floor(t0 * SR);
  const end = Math.floor((t0 + dur) * SR);
  let lp = 0;
  for (let i = start; i < end; i++) {
    const t = (i - start) / SR;
    const p = t / dur;
    // Rising saw: 180 -> 860 Hz with tremolo accelerating into the chase.
    const phase =
      TAU * ((180 * dur) / (2.25 * Math.LN2)) * (Math.pow(2, 2.25 * p) - 1);
    const body = soft(saw(phase) * 1.3) * 0.6 + soft(saw(phase * 1.007) * 1.3) * 0.6;
    const trem = 0.7 + 0.3 * Math.sin(TAU * (4 + 10 * p) * t);
    lp += (0.05 + 0.2 * p) * (noise() - lp);
    const env = (0.08 + 0.3 * p * p) * trem;
    const v = body * env + lp * (0.05 + 0.25 * p * p);
    L[i] += v * 0.8;
    R[i] += v;
  }
}

// ---------- frame 540 (18.0 s): door slam + sub drop + eerie pad ----------
function renderSlamAndEerie() {
  const T = MUSIC_END;
  // Pneumatic slam: heavy thud sweeping 70 -> 26 Hz.
  {
    const start = Math.floor(T * SR);
    const end = Math.min(SAMPLES, Math.ceil((T + 0.9) * SR));
    for (let i = start; i < end; i++) {
      const t = (i - T * SR) / SR;
      const phase = TAU * expSweepPhase(t, 70, 26, 0.7);
      const v = Math.sin(phase) * Math.exp(-4.5 * t) * 1.0;
      L[i] += v;
      R[i] += v;
    }
  }
  // Metallic door clank.
  const clank = [
    [612, 0.14, 5.5],
    [934, 0.1, 6.5],
    [1417, 0.07, 7.5],
    [2174, 0.045, 9],
  ];
  for (const [f, g, dec] of clank) {
    const start = Math.floor((T + 0.004) * SR);
    const end = Math.min(SAMPLES, Math.ceil((T + 1.1) * SR));
    for (let i = start; i < end; i++) {
      const t = (i - (T + 0.004) * SR) / SR;
      const v = Math.sin(TAU * f * t) * g * Math.exp(-dec * t) * Math.min(1, t / 0.002);
      L[i] += v * 0.8;
      R[i] += v * 1.2;
    }
  }
  // Air-release hiss (sealing doors).
  {
    let lp = 0;
    const start = Math.floor((T + 0.02) * SR);
    const end = Math.min(SAMPLES, Math.ceil((T + 0.8) * SR));
    for (let i = start; i < end; i++) {
      const t = (i - (T + 0.02) * SR) / SR;
      lp += 0.35 * (noise() - lp);
      const v = (noise() - lp * 0.5) * Math.exp(-6 * t) * 0.3;
      L[i] += v * 1.05;
      R[i] += v * 0.95;
    }
  }
  // Sub-bass drop.
  {
    const start = Math.floor((T + 0.05) * SR);
    const end = Math.min(SAMPLES, Math.ceil((T + 2.2) * SR));
    for (let i = start; i < end; i++) {
      const t = (i - (T + 0.05) * SR) / SR;
      const phase = TAU * expSweepPhase(t, 55, 25, 1.6);
      const v = Math.sin(phase) * Math.exp(-1.4 * t) * 0.85;
      L[i] += v;
      R[i] += v;
    }
  }
  // Eerie ambient pad to 22.0 s: dissonant minor cluster, slow swell + tremolo.
  {
    const cluster = [110.0, 116.54, 164.81, 220.0];
    const start = Math.floor((T + 0.1) * SR);
    for (let i = start; i < SAMPLES; i++) {
      const t = (i - start) / SR;
      const attack = Math.min(1, t / 1.1);
      const wobble = 0.72 + 0.28 * Math.sin(TAU * 0.5 * t);
      let v = 0;
      for (let k = 0; k < cluster.length; k++) {
        v += Math.sin(TAU * cluster[k] * t + k * 1.3) * (k < 2 ? 0.4 : 0.24);
      }
      v *= 0.2 * wobble * attack;
      const shimmer = Math.sin(TAU * 0.25 * t) * 0.03;
      L[i] += v * (1 + shimmer);
      R[i] += v * (1 - shimmer);
    }
  }
  // Heartbeat kicks under the eerie pad.
  for (let k = 0; k < 4; k++) {
    const t0 = T + 0.7 + k * 0.9;
    const start = Math.floor(t0 * SR);
    const end = Math.min(SAMPLES, Math.ceil((t0 + 0.4) * SR));
    for (let i = start; i < end; i++) {
      const t = (i - t0 * SR) / SR;
      const phase = TAU * (36 * t + (55 / 20) * (1 - Math.exp(-20 * t)));
      const v = Math.sin(phase) * Math.exp(-7 * t) * 0.42;
      L[i] += v;
      R[i] += v;
    }
  }
}

// ---------- multi-pass processing: bass LP+saturate, pad resonant LP, lead echo ----------
function processInstruments() {
  // Sub-bass: 2-pole LP at ~550 Hz, then warm tanh saturation, center pan.
  {
    let lp = 0;
    let bp = 0;
    const f = 2 * Math.sin((Math.PI * 550) / SR);
    const q = 0.9;
    for (let i = 0; i < SAMPLES; i++) {
      const x = bassBuf[i];
      lp += f * bp;
      bp += f * (x - lp - q * bp);
      const v = soft(lp * 1.8) * 0.62;
      L[i] += v;
      R[i] += v;
    }
  }
  // Pads: resonant LP sweeping 400 -> 2200 Hz once per 4-bar loop.
  {
    let lpL = 0;
    let bpL = 0;
    let lpR = 0;
    let bpR = 0;
    const q = 0.14;
    for (let i = 0; i < SAMPLES; i++) {
      const t = i / SR;
      const fc = 400 + 1800 * (0.5 - 0.5 * Math.cos((TAU * t) / (BAR * 4)));
      const f = Math.min(1, 2 * Math.sin((Math.PI * fc) / SR));
      lpL += f * bpL;
      bpL += f * (padL[i] - lpL - q * bpL);
      lpR += f * bpR;
      bpR += f * (padR[i] - lpR - q * bpR);
      L[i] += lpL * 2.2;
      R[i] += lpR * 2.2;
    }
  }
  // Lead: dotted-eighth feedback echo, slight stereo spread on the echoes.
  {
    const delay = Math.round(BEAT * 0.75 * SR); // dotted eighth
    const echo = new Float64Array(SAMPLES);
    for (let i = 0; i < SAMPLES; i++) {
      const prev = i - delay >= 0 ? echo[i - delay] : 0;
      echo[i] = leadBuf[i] + prev * 0.38;
      L[i] += leadBuf[i] * 0.9 + echo[i] * 0.2;
      R[i] += leadBuf[i] * 0.9 + (i >= 240 ? echo[i - 240] : 0) * 0.24;
    }
  }
}

// ---------- master chain + WAV writing ----------
function masterAndWrite() {
  // Spec limiter: soft-clip through tanh(sample * 0.85), then normalize.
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

renderKick();
renderSnare();
renderHats();
renderBass();
renderPads();
renderLead();
renderChimeAndAlarm();
renderKnocks();
renderRiser();
renderSlamAndEerie();
processInstruments();
const { bytes, peak, norm } = masterAndWrite();

console.log('subway-3am-mix.wav written:', OUT_PATH);
console.log(`  ${DURATION.toFixed(1)}s - ${SR} Hz - 16-bit stereo - ${(bytes / 1024 / 1024).toFixed(2)} MB`);
console.log(`  peak=${peak.toFixed(3)} normalize=${norm.toFixed(3)}`);
