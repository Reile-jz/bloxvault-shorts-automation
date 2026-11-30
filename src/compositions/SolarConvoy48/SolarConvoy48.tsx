import React from 'react';
import { AbsoluteFill, Audio, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { useThree } from '@react-three/fiber';
import { ThreeCanvas } from '@remotion/three';
import * as THREE from 'three';
import { CanyonWorld } from './CanyonWorld';
import {
  ACT1_END,
  FINAL_DIST,
  HarpoonTether,
  HeroInterceptor,
  CrimsonHarvesterRig,
  MiraCharacter,
  MoltenBoulders,
  ThrusterDustClouds,
  getCarPose,
  getHarvesterPose,
  hash,
  storyDist,
} from './assets';

// "solar-convoy-48" — 48 s, 1440-frame, 1080x1920 vertical low-poly sci-fi
// story short. Act 1 setup at the relay outpost -> Act 2 harvester ambush ->
// Act 3 magnetic harpoon twist -> Act 4 nitro leap across Devil's Gorge ->
// Act 5 Outpost Dawn rescue. Deterministic: everything derives from
// useCurrentFrame(). No post-processing, no white flashes.

const CAPTION_FONT = '"Arial Black", Impact, "Montserrat", "Segoe UI", sans-serif';

interface CaptionDef {
  start: number;
  end: number;
  accent: string;
  text: string;
  trailingIcon?: boolean;
}

const CAPTIONS: CaptionDef[] = [
  { start: 10, end: 125, accent: '#facc15', text: 'KAEL: ONE SOLAR CORE LEFT BEFORE OUTPOST DAWN FREEZES.' },
  { start: 135, end: 260, accent: '#38bdf8', text: "MIRA: DON'T STOP FOR ANYTHING. REACH THE RIDGE BY SUNDOWN!" },
  { start: 275, end: 405, accent: '#facc15', text: 'OUT OF NOWHERE, AN IRON HARVESTER RIG AMBUSHES THE PASS!' },
  { start: 415, end: 560, accent: '#38bdf8', text: 'LASERS AND MAGMA BOULDERS RAIN ACROSS THE CANYON!' },
  { start: 575, end: 735, accent: '#facc15', text: "A MAGNETIC HARPOON LOCKS ONTO KAEL'S REAR WING!" },
  { start: 745, end: 865, accent: '#38bdf8', text: 'THE BRIDGE IS GONE — DETACH THE WING AND SLINGSHOT!' },
  { start: 875, end: 1055, accent: '#facc15', text: "FULL SOLAR OVERDRIVE ACROSS DEVIL'S GORGE!" },
  { start: 1065, end: 1165, accent: '#38bdf8', text: 'THE HARVESTER PLUNGES INTO THE ABYSS!' },
  { start: 1175, end: 1305, accent: '#facc15', text: 'SOLAR CORE CONNECTED — OUTPOST DAWN IS SAVED!' },
  {
    start: 1315,
    end: 1432,
    accent: '#38bdf8',
    text: "WOULD YOU HAVE RISKED THAT JUMP? COMMENT 'SOLAR'",
    trailingIcon: true,
  },
];

// ---------- stateless deterministic camera ----------
// Five acts, distance >= 8.0 on every vehicle shot, continuous drone drift and
// velocity vibration, extra micro-shake at the nitro launch and touchdown.

function CinematicCamera() {
  const frame = useCurrentFrame();
  const { camera } = useThree();
  const pose = getCarPose(frame);
  const harv = getHarvesterPose(frame);

  let px = 10;
  let py = 4;
  let pz = 16;
  let tx = 0;
  let ty = 1.1;
  let tz = 0;
  let shakeAmp = 0.02;

  if (frame < 130) {
    // ACT 1a — medium-wide establishing shot: Kael idling with the Solar Core,
    // Mira waving beside the relay tower.
    const p = frame / 130;
    px = interpolate(p, [0, 1], [9.4, 8.4]);
    py = interpolate(p, [0, 1], [4.2, 4.0]);
    pz = interpolate(p, [0, 1], [15.0, 13.8]);
    tx = -2.6;
    ty = 1.25;
    tz = -4.8;
    shakeAmp = 0.012;
  } else if (frame < ACT1_END) {
    // ACT 1b — low front-3/4 hero tracking as he accelerates into the sunset.
    const p = (frame - 130) / (ACT1_END - 130);
    px = pose.x + interpolate(p, [0, 1], [-6.44, -5.29]);
    py = pose.y + 2.7;
    pz = pose.z + interpolate(p, [0, 1], [-9.66, -10.81]);
    tx = pose.x * 0.8;
    ty = pose.y + 0.7;
    tz = 0;
    shakeAmp = 0.02;
  } else if (frame < 410) {
    // ACT 2a — high front-3/4 chase revealing the Harvester emerging behind.
    const p = (frame - 270) / 140;
    px = pose.x + interpolate(p, [0, 1], [-4.83, -3.68]);
    py = pose.y + interpolate(p, [0, 1], [5.98, 5.4]);
    pz = pose.z - interpolate(p, [0, 1], [12.07, 11.04]);
    tx = pose.x * 0.4;
    ty = pose.y + 1.5;
    tz = 1.5;
    shakeAmp = 0.028;
  } else if (frame < 570) {
    // ACT 2b — dynamic 3/4 rear-side slalom tracking past the magma boulders.
    const p = (frame - 410) / 160;
    px = pose.x + interpolate(p, [0, 1], [6.67, 5.98]);
    py = pose.y + 3.1;
    pz = pose.z + interpolate(p, [0, 1], [8.28, 7.36]);
    tx = pose.x;
    ty = pose.y + 0.8;
    tz = 0;
    shakeAmp = 0.03;
  } else if (frame < 740) {
    // ACT 3a — high over-the-shoulder shot from behind the Harvester: the rig
    // dominates the frame while Kael runs ahead on the end of the tether.
    const p = (frame - 570) / 170;
    px = interpolate(p, [0, 1], [-11, -10]);
    py = interpolate(p, [0, 1], [9.4, 9.8]);
    pz = pose.z + harv.z + 15;
    tx = 0;
    ty = 3.1;
    tz = harv.z * 0.9;
    shakeAmp = 0.026;
  } else if (frame < 870) {
    // ACT 3b — rear-quarter action: tether straining, wing away at 810, chasm ahead.
    const p = (frame - 740) / 130;
    px = pose.x + interpolate(p, [0, 1], [5.8, 5.2]);
    py = pose.y + 2.7;
    pz = pose.z + interpolate(p, [0, 1], [-11.8, -10.6]);
    tx = pose.x * 0.5;
    ty = pose.y + 1.0;
    tz = 2.0;
    shakeAmp = 0.032;
  } else if (frame < 1060) {
    // ACT 4a — sweeping low hero flight over the gorge, speed lines on.
    const p = (frame - 870) / 190;
    px = pose.x + interpolate(p, [0, 1], [-8.74, -7.59]);
    py = pose.y + interpolate(p, [0, 1], [2.2, 3.0]);
    pz = pose.z + interpolate(p, [0, 1], [7.36, 6.21]);
    tx = pose.x * 0.5;
    ty = Math.max(0.9, pose.y * 0.78);
    tz = 0;
    shakeAmp = 0.05 * Math.exp(-Math.max(0, frame - 890) / 10) + 0.02;
  } else if (frame < 1170) {
    // ACT 4b — dramatic rear-3/4 touchdown descent into golden dust.
    const p = (frame - 1060) / 110;
    px = pose.x + interpolate(p, [0, 1], [5.4, 4.7]);
    py = pose.y + interpolate(p, [0, 1], [2.5, 2.3]);
    pz = pose.z + interpolate(p, [0, 1], [9.7, 8.8]);
    tx = pose.x * 0.6;
    ty = pose.y + 0.6;
    tz = -1.6;
    shakeAmp = 0.026;
  } else if (frame < 1310) {
    // ACT 5a — medium-wide arrival: the settlement and spire ahead.
    const p = (frame - 1170) / 140;
    px = pose.x + interpolate(p, [0, 1], [-8.2, -7.4]);
    py = pose.y + interpolate(p, [0, 1], [3.9, 4.4]);
    pz = pose.z + interpolate(p, [0, 1], [10.8, 11.8]);
    tx = 0;
    ty = 1.9;
    tz = -3.2;
    shakeAmp = 0.016;
  } else {
    // ACT 5b — ascending pull-back orbit over the lit Outpost Dawn: the car
    // holds centre frame while the settlement and the ignited spire rise behind.
    const p = (frame - 1310) / 130;
    const ang = interpolate(p, [0, 1], [0.26, 1.05]);
    const r = interpolate(p, [0, 1], [15.5, 19.5]);
    px = Math.sin(ang) * r;
    py = interpolate(p, [0, 1], [4.5, 7.5]);
    pz = Math.cos(ang) * r + 1.6;
    tx = 0;
    ty = 2.2;
    tz = -2.5;
    shakeAmp = 0.014;
  }

  // Nitro launch and touchdown micro-shakes.
  if (frame >= 890 && frame < 905) {
    shakeAmp += 0.06 * Math.exp(-(frame - 890) / 4);
  }
  if (frame >= 1170 && frame < 1184) {
    shakeAmp += 0.055 * Math.exp(-(frame - 1170) / 5);
  }

  // Continuous drone drift + velocity vibration.
  const vx = (hash(frame * 12.9898) - 0.5) * 2 * shakeAmp;
  const vy = (hash(frame * 45.1645) - 0.5) * 2 * shakeAmp * 0.7;
  const drift = Math.sin(frame * 0.045) * 0.14;
  const camY = Math.max(1.45, py + vy);

  camera.position.set(px + vx + drift * 0.4, camY, pz + drift);
  camera.lookAt(tx, ty + vy * 0.5, tz);
  return null;
}

// ---------- radial anime speed lines (nitro leap) ----------

function SpeedLines({ frame }: { frame: number }) {
  const opacity = interpolate(frame, [870, 886, 1044, 1060], [0, 0.8, 0.8, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  if (opacity <= 0) return null;

  const lines = Array.from({ length: 46 }, (_, i) => {
    const ang = (i / 46) * Math.PI * 2 + frame * 0.012;
    const r1 = 26 + hash(i * 3.1) * 10;
    const r2 = 54 + hash(i * 7.7) * 26;
    const stretch = 1.62;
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
        strokeWidth={0.4 + hash(i * 11.3) * 0.55}
        strokeLinecap="round"
        opacity={0.3 + hash(i * 5.9) * 0.55 * opacity}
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

// ---------- flex-gap word captions ----------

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
        bottom: '19%',
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          maxWidth: 1000,
          padding: '0 44px',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          columnGap: 18,
          rowGap: 8,
        }}
      >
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
          const scale = 0.62 + 0.38 * pop + 0.16 * activePop;
          const opacity = Math.max(0, Math.min(1, pop * 1.7));
          return (
            <span
              key={`${caption.start}-${i}`}
              style={{
                display: 'inline-block',
                fontFamily: CAPTION_FONT,
                fontWeight: 900,
                fontSize: 60,
                lineHeight: 1.08,
                letterSpacing: 0.5,
                textTransform: 'uppercase',
                color: isActive ? caption.accent : '#fff7ed',
                transform: `translateY(${(1 - pop) * 16}px) scale(${scale})`,
                WebkitTextStroke: '3px #000',
                paintOrder: 'stroke fill',
                textShadow: '0 6px 0 #000, 0 0 28px rgba(0,0,0,0.45)',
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
              display: 'inline-flex',
              alignItems: 'center',
              transform: `translateY(${Math.sin(frame * 0.18) * 8}px)`,
              filter: 'drop-shadow(0 0 14px rgba(250, 204, 21, 0.85))',
              opacity: interpolate(frame, [caption.start + 40, caption.start + 55], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              }),
            }}
          >
            <svg width="58" height="58" viewBox="0 0 24 24" fill="none">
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

export const SolarConvoy48: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const pose = getCarPose(frame);
  const outpostZ = storyDist(frame) - FINAL_DIST;
  const coreLit = frame < 1250;
  const ignite = frame >= 1260;

  return (
    <AbsoluteFill style={{ backgroundColor: '#4c3575' }}>
      {/* Deterministic 48 s synthesized score (scripts/generate-solar-convoy-audio.mjs) */}
      <Audio src={staticFile('audio/solar-convoy-mix.wav')} />

      <ThreeCanvas
        width={width}
        height={height}
        camera={{ position: [10, 4, 16], fov: 60, near: 0.1, far: 500 }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
        dpr={1}
      >
        {/* Balanced sunset lighting — warm hemisphere, golden key, violet rim */}
        <hemisphereLight args={['#f5a962', '#7c3f2c', 1.25]} />
        <directionalLight position={[22, 32, 18]} intensity={1.85} color="#fed7aa" />
        <directionalLight position={[-18, 16, -14]} intensity={0.85} color="#e879f9" />

        {/* Scene fog: attached at the scene root so every world mesh picks it up */}
        <fog attach="fog" args={['#d9826c', 36, 125]} />

        {/* Solar Core glow on the rear deck */}
        <pointLight
          position={[pose.x, pose.y + 1.4, 1.6]}
          intensity={coreLit ? 1.2 : 0.15}
          color="#fbbf24"
          distance={9}
          decay={2}
        />
        {/* Outpost Dawn ignition floodlight */}
        <pointLight
          position={[0, 11, outpostZ - 7.5]}
          intensity={ignite ? 3.5 : 0.2}
          color="#fbbf24"
          distance={70}
          decay={2}
        />

        <CanyonWorld frame={frame} />
        <HeroInterceptor frame={frame} />
        <CrimsonHarvesterRig frame={frame} />
        <HarpoonTether frame={frame} />
        <MoltenBoulders frame={frame} />
        <ThrusterDustClouds frame={frame} />

        {/* Mira at the relay outpost (Act 1), riding with the outpost as it recedes */}
        <group visible={frame < 210}>
          <MiraCharacter
            frame={frame}
            position={[-6.9, 0.32, -11 - storyDist(frame) + 1.4]}
            waving={frame < 200}
            facing={-2.5}
          />
        </group>
        {/* Mira waving at Outpost Dawn (Act 5) */}
        <group visible={frame >= 1130}>
          <MiraCharacter frame={frame} position={[4.8, 0.02, outpostZ + 2.6]} waving facing={2.6} />
        </group>

        <CinematicCamera />
      </ThreeCanvas>

      <SpeedLines frame={frame} />
      <Captions frame={frame} />
    </AbsoluteFill>
  );
};
