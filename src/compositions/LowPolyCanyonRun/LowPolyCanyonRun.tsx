import React from 'react';
import { AbsoluteFill, Audio, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { useThree } from '@react-three/fiber';
import { ThreeCanvas } from '@remotion/three';
import * as THREE from 'three';
import { CanyonWorld } from './CanyonWorld';
import {
  LEAP_END,
  LEAP_START,
  LowPolyHoverCar,
  ThrusterDustClouds,
  TOUCHDOWN_FRAME,
  getCarPose,
} from './assets';

// "low-poly-canyon-run" — 24 s vertical low-poly story short (1080x1920, 30
// fps, 720 frames). Sunset canyon hover-car run: hook -> canyon quake ->
// boulder slalom -> collapsed bridge -> nitro canyon leap (frame 450) ->
// celebratory sunset orbit + CTA. Warm golden-hour lighting only — no white
// flashes, no post-processing. Deterministic: everything derives from
// useCurrentFrame().

const CAPTION_FONT = '"Arial Black", Impact, "Montserrat", "Segoe UI", sans-serif';

interface CaptionDef {
  start: number;
  end: number;
  accent: string;
  text: string;
  trailingIcon?: boolean;
}

const CAPTIONS: CaptionDef[] = [
  { start: 5, end: 85, accent: '#facc15', text: 'AT SUNSET, RED ROCK CANYON COLLAPSES.' },
  { start: 95, end: 205, accent: '#38bdf8', text: 'ONE LAST RUN... AND BOULDERS ARE FALLING!' },
  { start: 215, end: 340, accent: '#facc15', text: 'WEAVE THROUGH THE ROCKSLIDE AT FULL SPEED!' },
  { start: 350, end: 445, accent: '#38bdf8', text: 'THE CANYON BRIDGE IS GONE — HIT NITRO NOW!' },
  { start: 455, end: 595, accent: '#facc15', text: 'FULL THRUST ACROSS THE GORGE!' },
  {
    start: 605,
    end: 716,
    accent: '#38bdf8',
    text: "WOULD YOU SURVIVE THIS RUN? COMMENT 'POLY'",
    trailingIcon: true,
  },
];

function hash(n: number): number {
  const s = Math.sin(n) * 43758.5453123;
  return s - Math.floor(s);
}

// ---------- stateless deterministic camera ----------
// Six sharp cuts (90 / 210 / 275 / 345 / 450 / 600) with continuous drone
// drift + velocity vibration, micro-shake at the nitro launch, and camera
// height kept >= 1.4 so sightlines to the hover-car stay clean.

function CinematicCamera() {
  const frame = useCurrentFrame();
  const { camera } = useThree();
  const pose = getCarPose(frame);

  let px = 2.6;
  let py = 1.45;
  let pz = -6.8;
  let tx = 0;
  let ty = 1.0;
  let tz = 0;
  let shakeAmp = 0.02;

  if (frame < 90) {
    // SHOT 1 (0-90) Hook: low front-3/4 hero tracking into the sunset.
    const p = frame / 90;
    px = interpolate(p, [0, 1], [2.6, 2.15]);
    py = interpolate(p, [0, 1], [1.45, 1.55]);
    pz = interpolate(p, [0, 1], [-6.8, -5.5]);
    tx = pose.x * 0.5;
    ty = 1.0;
    tz = 0;
    shakeAmp = 0.025;
  } else if (frame < 210) {
    // SHOT 2 (90-210) Canyon quake: orbital sweep to a high rear-3/4 chase.
    const p = (frame - 90) / 120;
    px = interpolate(p, [0, 1], [2.1, -2.3]);
    py = interpolate(p, [0, 1], [4.2, 4.7]);
    pz = interpolate(p, [0, 1], [7.6, 6.9]);
    tx = 0;
    ty = 1.1;
    tz = -1.5;
    shakeAmp = 0.03; // quake rumble
  } else if (frame < 275) {
    // SHOT 3a (210-275) Slalom: left-lane wheel-level side tracking.
    const p = (frame - 210) / 65;
    px = interpolate(p, [0, 1], [-5.3, -4.8]);
    py = 1.5;
    pz = interpolate(p, [0, 1], [1.9, -0.7]);
    tx = pose.x;
    ty = 1.0;
    tz = 0;
    shakeAmp = 0.035;
  } else if (frame < 345) {
    // SHOT 3b (275-345) Slalom: right-lane side tracking cut.
    const p = (frame - 275) / 70;
    px = interpolate(p, [0, 1], [5.3, 4.8]);
    py = 1.5;
    pz = interpolate(p, [0, 1], [0.5, -1.9]);
    tx = pose.x;
    ty = 1.0;
    tz = 0;
    shakeAmp = 0.035;
  } else if (frame < 450) {
    // SHOT 4 (345-450) Collapsed bridge crisis: front-quarter zoom at the gap.
    const p = (frame - 345) / 105;
    px = interpolate(p, [0, 1], [1.75, 1.2]);
    py = interpolate(p, [0, 1], [1.7, 1.9]);
    pz = interpolate(p, [0, 1], [-6.4, -8.3]);
    tx = 0;
    ty = 1.05;
    tz = -5.0;
    shakeAmp = 0.028;
  } else if (frame < 600) {
    // SHOT 5 (450-600) Nitro canyon leap: wide side tracking following the arc.
    const p = (frame - 450) / 150;
    px = interpolate(p, [0, 1], [-5.9, -5.1]);
    py = interpolate(p, [0, 1], [2.3, 3.1]);
    pz = interpolate(p, [0, 1], [-2.4, -4.3]);
    tx = pose.x * 0.6;
    ty = Math.min(5.4, 0.6 + pose.y * 0.8);
    tz = 0;
    shakeAmp = 0.05 * Math.exp(-(frame - 450) / 9) + 0.022;
  } else {
    // SHOT 6 (600-720) Sunset horizon: celebratory orbit toward the sun + CTA.
    const p = (frame - 600) / 120;
    const ang = interpolate(p, [0, 1], [0.55, 2.35]);
    const r = interpolate(p, [0, 1], [7.0, 5.6]);
    px = Math.sin(ang) * r;
    py = 2.15 + 0.25 * Math.sin(p * Math.PI);
    pz = Math.cos(ang) * r - 1.2;
    tx = 0;
    ty = 1.05;
    tz = 0;
    shakeAmp = 0.018;
  }

  // Touchdown thump shake.
  if (frame >= TOUCHDOWN_FRAME && frame < TOUCHDOWN_FRAME + 14) {
    shakeAmp += 0.05 * Math.exp(-(frame - TOUCHDOWN_FRAME) / 5);
  }

  // Continuous drone drift + velocity vibration (deterministic).
  const vx = (hash(frame * 12.9898) - 0.5) * 2 * shakeAmp;
  const vy = (hash(frame * 45.1645) - 0.5) * 2 * shakeAmp * 0.7;
  const drift = Math.sin(frame * 0.045) * 0.12;

  camera.position.set(px + vx + drift * 0.4, py + vy, pz + drift);
  camera.lookAt(tx, ty, tz);
  return null;
}

// ---------- 2D anime speed lines (nitro leap only, 450-600) ----------
function SpeedLines({ frame }: { frame: number }) {
  const opacity = interpolate(frame, [LEAP_START, LEAP_START + 14, LEAP_END - 14, LEAP_END], [0, 0.85, 0.85, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  if (opacity <= 0) return null;
  const lines = Array.from({ length: 42 }, (_, i) => {
    const ang = (i / 42) * Math.PI * 2 + frame * 0.014;
    const r1 = 30 + hash(i * 3.1) * 9;
    const r2 = 52 + hash(i * 7.7) * 22;
    const stretch = 1.55; // stretch radially for the tall 9:16 frame
    const x1 = 50 + Math.cos(ang) * r1 * stretch * 0.62;
    const y1 = 50 + Math.sin(ang) * r1;
    const x2 = 50 + Math.cos(ang) * r2 * stretch * 0.62;
    const y2 = 50 + Math.sin(ang) * r2;
    return (
      <line
        key={i}
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={i % 3 === 0 ? '#facc15' : '#ffffff'}
        strokeWidth={0.45 + hash(i * 11.3) * 0.5}
        strokeLinecap="round"
        opacity={0.35 + hash(i * 5.9) * 0.5}
      />
    );
  });
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', opacity }}>
      <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
        {lines}
      </svg>
    </AbsoluteFill>
  );
}

// ---------- word-spaced pop captions (single clean CTA at the end) ----------
function Captions({ frame }: { frame: number }) {
  const { fps } = useVideoConfig();
  const caption = CAPTIONS.find((c) => frame >= c.start && frame <= c.end);
  if (!caption) return null;

  const words = caption.text.split(' ');
  const span = (caption.end - caption.start) / words.length;

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: '21%',
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
      }}
    >
      <div style={{ maxWidth: 940, padding: '0 44px', textAlign: 'center' }}>
        {words.map((word, i) => {
          const wordStart = caption.start + Math.round(i * span);
          const isActive = frame >= wordStart && frame < wordStart + span;
          const pop = spring({
            frame: frame - wordStart,
            fps,
            config: { damping: 12, stiffness: 220, mass: 0.6 },
          });
          const activePop = isActive
            ? spring({
                frame: frame - wordStart,
                fps,
                config: { damping: 9, stiffness: 330, mass: 0.5 },
              })
            : 0;
          const scale = 0.55 + 0.45 * pop + 0.2 * activePop;
          const opacity = Math.max(0, Math.min(1, pop * 1.6));
          return (
            <span
              key={`${caption.start}-${i}`}
              style={{
                display: 'inline-block',
                marginRight: '16px',
                marginBottom: '8px',
                fontFamily: CAPTION_FONT,
                fontWeight: 900,
                fontSize: 64,
                lineHeight: 1.06,
                letterSpacing: 1,
                textTransform: 'uppercase',
                color: isActive ? caption.accent : '#fff7ed',
                transform: `translateY(${(1 - pop) * 18}px) scale(${scale})`,
                WebkitTextStroke: '3px #000',
                paintOrder: 'stroke fill',
                textShadow: '0 6px 0 #000, 0 0 30px rgba(0,0,0,0.45)',
                opacity,
              }}
            >
              {word}
            </span>
          );
        })}
        {caption.trailingIcon ? (
          <span
            style={{
              display: 'inline-block',
              marginRight: '16px',
              marginBottom: '8px',
              transform: `translateY(${Math.sin(frame * 0.18) * 8}px)`,
              filter: 'drop-shadow(0 0 14px rgba(250, 204, 21, 0.85))',
              opacity: interpolate(frame, [caption.start + 40, caption.start + 55], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              }),
            }}
          >
            <svg width="60" height="60" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 3v14m0 0l-6-6m6 6l6-6"
                stroke="#facc15"
                strokeWidth="3.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path d="M4 21h16" stroke="#facc15" strokeWidth="3.4" strokeLinecap="round" />
            </svg>
          </span>
        ) : null}
      </div>
    </div>
  );
}

// ---------- main composition ----------
export const LowPolyCanyonRun: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const pose = getCarPose(frame);

  return (
    <AbsoluteFill style={{ backgroundColor: '#4c3575' }}>
      {/* Deterministic synthesized soundtrack (scripts/generate-lowpoly-audio.mjs) */}
      <Audio src={staticFile('audio/lowpoly-run-mix.wav')} />

      <ThreeCanvas
        width={width}
        height={height}
        camera={{ position: [2.6, 1.45, -6.8], fov: 50, near: 0.1, far: 400 }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
        dpr={1}
      >
        {/* Warm golden-hour lighting — zero crushed blacks, zero whiteout */}
        <hemisphereLight args={['#f5a962', '#7c3f2c', 1.25]} />
        <directionalLight position={[22, 32, 18]} intensity={1.85} color="#fed7aa" />
        <directionalLight position={[-18, 16, -14]} intensity={0.85} color="#e879f9" />

        <CanyonWorld frame={frame} />
        <LowPolyHoverCar frame={frame} />
        <ThrusterDustClouds frame={frame} pose={pose} />

        <CinematicCamera />
      </ThreeCanvas>

      <SpeedLines frame={frame} />
      <Captions frame={frame} />
    </AbsoluteFill>
  );
};
