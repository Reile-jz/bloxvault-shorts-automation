import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Edges } from '@react-three/drei';
import { interpolate } from 'remotion';

// "solar-convoy-48" shared assets: story timeline, scroll integration, cached
// procedural canvas textures, the sculpted hero interceptor + pilot, the
// Crimson Harvester war-crawler, Mira, molten boulders and thruster dust.
// Everything is a pure function of the frame — no Math.random, no Date.now,
// no useFrame, no effects.

export const FPS = 30;
export const DURATION_FRAMES = 1440;

// World scroll speed (units per frame). Kael hovers at z = 0 and the desert
// streams toward +z beneath him.
export const SPEED = 0.55;

// Act boundaries (camera choreography cuts live on these).
export const ACT1_END = 270;
export const ACT2_END = 570;
export const ACT3_END = 870;
export const ACT4_END = 1170;

// Story beats.
export const LEAP_START = 890;
export const LEAP_END = 1170;
export const TOUCHDOWN_FRAME = 1170;
export const GAP_CROSS = 1030; // gorge centre passes the car at the arc peak
export const WING_DETACH = 810;
export const HARPOON_START = 585;
export const SPIRE_IGNITE = 1260;

const CLAMP = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export function hash(n: number): number {
  const s = Math.sin(n) * 43758.5453123;
  return s - Math.floor(s);
}

// ---------- story distance / scroll ----------
// Kael idles at the relay outpost (0-130), accelerates (130-170), runs flat
// out until the outpost approach (1150) and brakes gently to a stop (1150-1230).

const RAMP_UP_START = 130;
const RAMP_UP_LEN = 40;
const BRAKE_START = 1150;
const BRAKE_LEN = 80;
const CRUISE_DIST = RAMP_UP_LEN * 0.5 * SPEED + (BRAKE_START - RAMP_UP_START - RAMP_UP_LEN) * SPEED;
export const FINAL_DIST = CRUISE_DIST + BRAKE_LEN * 0.5 * SPEED;

export function storyDist(frame: number): number {
  const f = Math.max(0, Math.min(DURATION_FRAMES, frame));
  if (f <= RAMP_UP_START) return 0;
  if (f <= RAMP_UP_START + RAMP_UP_LEN) {
    const u = (f - RAMP_UP_START) / RAMP_UP_LEN;
    return SPEED * RAMP_UP_LEN * 0.5 * u * u;
  }
  const base = SPEED * RAMP_UP_LEN * 0.5 + SPEED * (Math.min(f, BRAKE_START) - RAMP_UP_START - RAMP_UP_LEN);
  if (f <= BRAKE_START) return base;
  const t = Math.min(f - BRAKE_START, BRAKE_LEN);
  return base + SPEED * (t - (t * t) / (2 * BRAKE_LEN));
}

export const GAP_Z_AT_ZERO = storyDist(GAP_CROSS);

// ---------- car choreography ----------

export interface CarPose {
  x: number;
  y: number;
  z: number;
  rotX: number;
  rotZ: number;
  thruster: number;
  airborne: boolean;
}

export function getCarX(frame: number): number {
  if (frame < 130) return 0;
  if (frame < 270) return interpolate(frame, [130, 200, 270], [0, -0.7, 0.2], CLAMP);
  if (frame < 410) return Math.sin((frame - 270) * 0.055) * 0.9;
  if (frame < 570) return Math.sin((frame - 410) * 0.112) * 2.3; // slalom ±2.3
  if (frame < 740) return interpolate(frame, [570, 640, 740], [0, 1.5, 1.1], CLAMP);
  if (frame < 870) return Math.sin((frame - 740) * 0.09) * 0.9;
  if (frame < LEAP_END) return 0;
  return Math.sin(frame * 0.04) * 0.25;
}

export function getCarPose(frame: number): CarPose {
  const x = getCarX(frame);

  // Bank from lateral velocity (pure finite difference of the lane line).
  const dx =
    getCarX(Math.min(frame + 2, DURATION_FRAMES - 1)) -
    getCarX(Math.max(frame - 2, 0));
  const rotZ = Math.max(-0.4, Math.min(0.4, -dx * 1.15));

  // Pitch: nose-up launch, level at the apex, nose-down descent.
  let rotX = -0.015 + Math.sin(frame * 0.42) * 0.008;
  if (frame >= LEAP_START && frame < LEAP_END) {
    const p = (frame - LEAP_START) / (LEAP_END - LEAP_START);
    rotX = Math.cos(Math.PI * p) * 0.26;
  }

  // Hover height + suspension bob + parabolic canyon leap.
  let y = 0.62 + Math.sin(frame * 0.42) * 0.06;
  let airborne = false;
  if (frame >= LEAP_START && frame < LEAP_END) {
    const p = (frame - LEAP_START) / (LEAP_END - LEAP_START);
    y = 0.62 + 8.6 * Math.sin(Math.PI * p);
    airborne = p > 0.02 && p < 0.98;
  }

  // Thruster flare: cruise pulse, nitro burst at the leap, landing flare.
  let thruster = 1 + 0.14 * Math.sin(frame * 0.5);
  if (frame >= 860 && frame < LEAP_START) {
    thruster = Math.max(thruster, 1 + ((frame - 860) / (LEAP_START - 860)) * 1.5);
  } else if (frame >= LEAP_START && frame < LEAP_END) {
    thruster = 2.4;
  }
  if (frame >= TOUCHDOWN_FRAME && frame < TOUCHDOWN_FRAME + 34) {
    thruster = Math.max(thruster, 1 + 1.2 * Math.exp(-(frame - TOUCHDOWN_FRAME) / 11));
  }

  return { x, y, z: 0, rotX, rotZ, thruster, airborne };
}

// ---------- harvester choreography ----------

export interface HarvesterPose {
  z: number;
  y: number;
  rotX: number;
  rotZ: number;
  visible: boolean;
  fall: number; // 0..1 plunge progress
}

export function getHarvesterPose(frame: number): HarvesterPose {
  let z = 30;
  if (frame < 560) {
    z = interpolate(frame, [270, 560], [30, 12], CLAMP);
  } else if (frame < WING_DETACH) {
    z = 12 + Math.sin(frame * 0.05) * 0.4;
  } else if (frame < 960) {
    z = interpolate(frame, [WING_DETACH, 960], [12, 20], CLAMP);
  } else {
    z = interpolate(frame, [960, 1060], [20, 13], CLAMP);
  }

  const fall = frame >= 960 ? Math.min(1, (frame - 960) / 100) : 0;
  const ease = fall * fall;
  const y = 0.35 - ease * 24;
  const rotX = -0.85 * ease;
  const rotZ = Math.sin(frame * 0.07) * 0.04 + ease * 0.22;
  return { z, y, rotX, rotZ, visible: frame >= 258 && frame <= 1070, fall };
}

// ---------- cached procedural textures ----------

export function createSkyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas context unavailable');
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#33254f');
  grad.addColorStop(0.22, '#5b3a72');
  grad.addColorStop(0.36, '#9d5c8c');
  grad.addColorStop(0.45, '#d9777f');
  grad.addColorStop(0.5, '#f5a962');
  grad.addColorStop(1, '#c9694a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);
  // Low warm sun glow just above the horizon (dome equator sits at v = 0.5).
  const sun = ctx.createRadialGradient(300, 244, 10, 300, 244, 190);
  sun.addColorStop(0, 'rgba(255, 236, 196, 0.96)');
  sun.addColorStop(0.32, 'rgba(255, 198, 132, 0.46)');
  sun.addColorStop(1, 'rgba(255, 198, 132, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, 512, 512);
  // Thin backlit cloud bands hugging the horizon.
  ctx.fillStyle = 'rgba(76, 53, 117, 0.28)';
  for (let i = 0; i < 5; i++) {
    const y = 150 + i * 22;
    ctx.fillRect(0, y, 512, 3 + i);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createHighwayTexture(): THREE.CanvasTexture {
  let s = 0x68bc31 | 0;
  const rng = () => {
    s = (Math.imul(s, 1664525) + 1013904223) | 0;
    return (s >>> 0) / 4294967296;
  };
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas context unavailable');
  ctx.fillStyle = '#5e4947';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) {
    const v = rng();
    ctx.fillStyle = v > 0.5 ? 'rgba(126, 102, 96, 0.16)' : 'rgba(58, 44, 42, 0.16)';
    ctx.fillRect(rng() * 512, rng() * 512, 2 + rng() * 5, 2 + rng() * 3);
  }
  ctx.fillStyle = '#3f3230';
  ctx.fillRect(0, 0, 34, 512);
  ctx.fillRect(478, 0, 34, 512);
  ctx.fillStyle = '#e8d9c8';
  ctx.fillRect(40, 0, 6, 512);
  ctx.fillRect(466, 0, 6, 512);
  ctx.fillStyle = '#facc15';
  for (let y = 0; y < 512; y += 96) {
    ctx.fillRect(251, y, 10, 52);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 30);
  tex.anisotropy = 4;
  return tex;
}

// Dark volcanic basalt split by glowing magma veins — used as both colour map
// and emissive map on the molten boulders.
export function createMoltenLavaTexture(): THREE.CanvasTexture {
  let s = 0x2f6d1b | 0;
  const rng = () => {
    s = (Math.imul(s, 1664525) + 1013904223) | 0;
    return (s >>> 0) / 4294967296;
  };
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas context unavailable');
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(0, 0, 512, 512);
  // Roughen the basalt with dark crags.
  for (let i = 0; i < 520; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(64, 52, 46, 0.5)' : 'rgba(12, 10, 9, 0.55)';
    const w = 6 + rng() * 26;
    ctx.beginPath();
    ctx.ellipse(rng() * 512, rng() * 512, w, w * (0.4 + rng() * 0.6), rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  // Glowing magma veins: jagged polylines, wide orange halo + hot yellow core.
  const vein = (color: string, width: number, alpha: number) => {
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    for (let v = 0; v < 16; v++) {
      let x = rng() * 512;
      let y = rng() * 512;
      ctx.beginPath();
      ctx.moveTo(x, y);
      const steps = 5 + Math.floor(rng() * 6);
      for (let k = 0; k < steps; k++) {
        x += (rng() - 0.5) * 92;
        y += 14 + rng() * 58;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  };
  vein('#ef4444', 14, 0.55);
  vein('#f97316', 7, 0.85);
  vein('#facc15', 2.6, 0.95);
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// Outpost Dawn walls. `dark` is the base colour map (unlit blue-grey windows);
// `lit` is the emissive map that lights those same windows warm gold.
export function createOutpostWindowTexture(lit: boolean): THREE.CanvasTexture {
  let s = lit ? 0x51af13 : 0x3c19d7 | 0;
  const rng = () => {
    s = (Math.imul(s, 1664525) + 1013904223) | 0;
    return (s >>> 0) / 4294967296;
  };
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas context unavailable');
  if (lit) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, 512, 512);
  } else {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 512, 512);
    // Corrugated steel panel seams.
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.lineWidth = 4;
    for (let x = 0; x <= 512; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let y = 0; y <= 512; y += 128) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
    // Rust patches.
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = `rgba(120, 72, 44, ${rng() * 0.22})`;
      ctx.fillRect(rng() * 512, rng() * 512, 4 + rng() * 22, 3 + rng() * 10);
    }
  }
  // Window grid: 4 columns x 5 rows of lit panes.
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 4; col++) {
      const x = 40 + col * 116;
      const y = 34 + row * 96;
      if (lit) {
        const warm = rng();
        ctx.fillStyle = warm > 0.78 ? '#fde68a' : warm > 0.3 ? '#fbbf24' : '#f59e0b';
        ctx.fillRect(x, y, 78, 52);
        ctx.fillStyle = 'rgba(255, 251, 235, 0.85)';
        ctx.fillRect(x + 6, y + 6, 30, 14);
      } else {
        ctx.fillStyle = rng() > 0.6 ? '#334155' : '#475569';
        ctx.fillRect(x, y, 78, 52);
        ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.fillRect(x + 6, y + 6, 30, 14);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSolarPanelTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas context unavailable');
  ctx.fillStyle = '#0f3b5c';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(103, 232, 249, 0.65)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 256; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  for (let y = 0; y <= 256; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ---------- hero interceptor + Kael + Solar Core ----------

const POD_OFFSETS: Array<[number, number]> = [
  [-0.98, 1.35],
  [0.98, 1.35],
  [-0.98, -1.2],
  [0.98, -1.2],
];

export function KaelPilot({ frame, rotZ }: { frame: number; rotZ: number }) {
  const geo = useMemo(
    () => ({
      torso: new THREE.BoxGeometry(0.42, 0.42, 0.3),
      shoulder: new THREE.SphereGeometry(0.14, 8, 6),
      arm: new THREE.CylinderGeometry(0.062, 0.05, 0.42, 6),
      hand: new THREE.SphereGeometry(0.07, 6, 5),
      helmet: new THREE.SphereGeometry(0.2, 12, 10),
      visor: new THREE.SphereGeometry(0.205, 12, 8, 0, Math.PI, 0.9, 1.2),
      scarf: new THREE.BoxGeometry(0.13, 0.05, 0.17),
    }),
    [],
  );

  const mats = useMemo(
    () => ({
      suit: new THREE.MeshStandardMaterial({ color: '#0e7490', flatShading: true, roughness: 0.6, metalness: 0.2 }),
      trim: new THREE.MeshStandardMaterial({ color: '#e2e8f0', flatShading: true, roughness: 0.55, metalness: 0.1 }),
      helmet: new THREE.MeshStandardMaterial({ color: '#f1f5f9', flatShading: true, roughness: 0.4, metalness: 0.15 }),
      visor: new THREE.MeshBasicMaterial({ color: '#22d3ee', toneMapped: false }),
      scarf: new THREE.MeshStandardMaterial({ color: '#dc2626', flatShading: true, roughness: 0.75, metalness: 0 }),
      glove: new THREE.MeshStandardMaterial({ color: '#1e293b', flatShading: true, roughness: 0.7, metalness: 0.2 }),
    }),
    [],
  );

  return (
    <group position={[0, 0.55, -0.3]} rotation={[0, 0, -rotZ * 0.55]}>
      {/* Seated torso + shoulders */}
      <mesh geometry={geo.torso} material={mats.suit} position={[0, 0.24, 0]} />
      <mesh geometry={geo.shoulder} material={mats.trim} position={[-0.23, 0.4, 0]} />
      <mesh geometry={geo.shoulder} material={mats.trim} position={[0.23, 0.4, 0]} />
      {/* Arms leaning on the bars */}
      <group position={[-0.24, 0.36, -0.02]} rotation={[1.15, 0, 0.18]}>
        <mesh geometry={geo.arm} material={mats.suit} position={[0, -0.2, 0]} />
        <mesh geometry={geo.hand} material={mats.glove} position={[0, -0.42, 0]} />
      </group>
      <group position={[0.24, 0.36, -0.02]} rotation={[1.15, 0, -0.18]}>
        <mesh geometry={geo.arm} material={mats.suit} position={[0, -0.2, 0]} />
        <mesh geometry={geo.hand} material={mats.glove} position={[0, -0.42, 0]} />
      </group>
      {/* Helmet + glowing cyan visor (visor faces -z) */}
      <mesh geometry={geo.helmet} material={mats.helmet} position={[0, 0.66, -0.02]} />
      <mesh
        geometry={geo.visor}
        material={mats.visor}
        position={[0, 0.66, -0.02]}
        rotation={[0, Math.PI, 0]}
        scale={[1.01, 1.01, 1.01]}
      />
      {/* 5-segment fluttering red scarf */}
      {[0, 1, 2, 3, 4].map((i) => {
        const w = Math.sin(frame * 0.55 - i * 0.7);
        return (
          <mesh
            key={`scarf${i}`}
            geometry={geo.scarf}
            material={mats.scarf}
            position={[w * 0.08 * (i + 1), 0.56 - i * 0.055, 0.12 + i * 0.15]}
            rotation={[0.25 + i * 0.05, w * 0.5, w * 0.4]}
            scale={[1 - i * 0.08, 1, 1]}
          />
        );
      })}
    </group>
  );
}

export function HeroInterceptor({ frame }: { frame: number }) {
  const pose = getCarPose(frame);

  const geo = useMemo(() => {
    // Beveled wedge hull: shape in (x, length) extruded upward.
    const hullShape = new THREE.Shape();
    hullShape.moveTo(-0.5, -2.55);
    hullShape.lineTo(0.5, -2.55);
    hullShape.lineTo(1.04, -1.05);
    hullShape.lineTo(1.04, 2.0);
    hullShape.lineTo(0.7, 2.55);
    hullShape.lineTo(-0.7, 2.55);
    hullShape.lineTo(-1.04, 2.0);
    hullShape.lineTo(-1.04, -1.05);
    hullShape.closePath();
    const hull = new THREE.ExtrudeGeometry(hullShape, {
      depth: 0.3,
      bevelEnabled: true,
      bevelSize: 0.1,
      bevelThickness: 0.09,
      bevelSegments: 2,
      steps: 1,
    });
    hull.rotateX(-Math.PI / 2);
    hull.translate(0, 0.2, 0);

    // Lathe turbo nozzle profile.
    const nozzleProfile = [
      new THREE.Vector2(0.3, 0),
      new THREE.Vector2(0.35, 0.05),
      new THREE.Vector2(0.3, 0.11),
      new THREE.Vector2(0.23, 0.26),
      new THREE.Vector2(0.31, 0.3),
      new THREE.Vector2(0.28, 0.46),
      new THREE.Vector2(0.19, 0.5),
    ];

    return {
      hull,
      deck: new THREE.BoxGeometry(1.5, 0.2, 2.5),
      nosePlate: new THREE.BoxGeometry(1.7, 0.12, 0.7),
      cockpitTub: new THREE.BoxGeometry(0.95, 0.22, 1.15),
      console: new THREE.BoxGeometry(0.7, 0.1, 0.24),
      lightBar: new THREE.BoxGeometry(1.15, 0.1, 0.08),
      podRing: new THREE.TorusGeometry(0.32, 0.09, 6, 14),
      podHub: new THREE.CylinderGeometry(0.2, 0.2, 0.12, 8),
      coreCone: new THREE.ConeGeometry(0.15, 0.46, 6),
      glowCone: new THREE.ConeGeometry(0.3, 0.95, 6),
      nozzle: new THREE.LatheGeometry(nozzleProfile, 12),
      nozzleInner: new THREE.CircleGeometry(0.18, 12),
      spoilerWing: new THREE.BoxGeometry(2.1, 0.1, 0.5),
      spoilerPost: new THREE.BoxGeometry(0.09, 0.34, 0.12),
      coreSphere: new THREE.SphereGeometry(0.3, 14, 12),
      coreRing: new THREE.TorusGeometry(0.4, 0.035, 6, 18),
      coreBase: new THREE.CylinderGeometry(0.26, 0.3, 0.14, 10),
      sideFin: new THREE.BoxGeometry(0.1, 0.34, 0.9),
    };
  }, []);

  const mats = useMemo(
    () => ({
      hull: new THREE.MeshStandardMaterial({ color: '#0e7490', flatShading: true, roughness: 0.42, metalness: 0.45 }),
      hullBright: new THREE.MeshStandardMaterial({ color: '#06b6d4', flatShading: true, roughness: 0.35, metalness: 0.4 }),
      dark: new THREE.MeshStandardMaterial({ color: '#0f172a', flatShading: true, roughness: 0.55, metalness: 0.6 }),
      gold: new THREE.MeshStandardMaterial({ color: '#facc15', flatShading: true, roughness: 0.25, metalness: 0.85 }),
      gunmetal: new THREE.MeshStandardMaterial({ color: '#3f3f46', flatShading: true, roughness: 0.4, metalness: 0.8 }),
      glass: new THREE.MeshStandardMaterial({
        color: '#0e7490',
        flatShading: true,
        roughness: 0.1,
        metalness: 0.5,
        transparent: true,
        opacity: 0.55,
      }),
      cyanLight: new THREE.MeshBasicMaterial({ color: '#67e8f9', toneMapped: false }),
      plasma: new THREE.MeshBasicMaterial({
        color: '#22d3ee',
        toneMapped: false,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
      }),
      coreGold: new THREE.MeshBasicMaterial({ color: '#fde047', toneMapped: false }),
      coreGlow: new THREE.MeshBasicMaterial({
        color: '#fbbf24',
        toneMapped: false,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
      }),
    }),
    [],
  );

  const coreVisible = frame < 1250;
  const coreScale = frame >= 1240 ? Math.max(0.05, 1 - (frame - 1240) / 10) : 1;
  const attached = frame < WING_DETACH;
  const wingT = Math.min(1, Math.max(0, (frame - WING_DETACH) / 90));
  const wingZ = 2.45 + wingT * 9.5;
  const wingY = 0.95 - wingT * 2.6 + 0.5 * wingT * Math.sin(wingT * Math.PI);
  const wingRotX = wingT * 9.0;

  return (
    <group position={[pose.x, pose.y, pose.z]} rotation={[pose.rotX, 0, pose.rotZ]}>
      {/* Beveled hull + neon edge outline */}
      <mesh geometry={geo.hull} material={mats.hull}>
        <Edges color="#67e8f9" threshold={20} />
      </mesh>

      {/* Raised rear deck + side fins */}
      <mesh geometry={geo.deck} material={mats.hullBright} position={[0, 0.48, 0.5]} />
      <mesh geometry={geo.sideFin} material={mats.hullBright} position={[-1.02, 0.1, 0.6]} />
      <mesh geometry={geo.sideFin} material={mats.hullBright} position={[1.02, 0.1, 0.6]} />

      {/* Nose plate + glowing cyan LED headlight bar */}
      <mesh geometry={geo.nosePlate} material={mats.hullBright} position={[0, 0.22, -2.1]} rotation={[0.08, 0, 0]} />
      <mesh geometry={geo.lightBar} material={mats.cyanLight} position={[0, 0.2, -2.46]} />

      {/* Open cockpit: dark tub, console, glass wind deflector */}
      <mesh geometry={geo.cockpitTub} material={mats.dark} position={[0, 0.44, -0.3]} />
      <mesh geometry={geo.console} material={mats.dark} position={[0, 0.52, -0.82]} rotation={[0.35, 0, 0]} />
      <mesh geometry={geo.lightBar} material={mats.cyanLight} position={[0, 0.54, -0.9]} scale={[0.5, 0.6, 1]} />

      {/* Kael in the open cockpit */}
      <KaelPilot frame={frame} rotZ={pose.rotZ} />

      {/* Solar Core capsule on the rear deck (glowing golden) */}
      <group visible={coreVisible} position={[0, 0.78, 1.5]} scale={[coreScale, coreScale, coreScale]}>
        <mesh geometry={geo.coreBase} material={mats.gunmetal} position={[0, -0.16, 0]} />
        <mesh geometry={geo.coreSphere} material={mats.coreGold} />
        <mesh geometry={geo.coreSphere} material={mats.coreGlow} scale={[1.5, 1.5, 1.5]} />
        <mesh geometry={geo.coreRing} material={mats.gold} rotation={[Math.PI / 2 + 0.35, 0, frame * 0.03]} />
        <mesh geometry={geo.coreRing} material={mats.gold} rotation={[Math.PI / 2 - 0.35, 0.5, -frame * 0.045]} />
      </group>

      {/* 4 tilted (28 deg) hover-turbine rings + pulsing plasma cones */}
      {POD_OFFSETS.map(([px, pz], i) => {
        const side = px < 0 ? -1 : 1;
        const pulse = 1 + 0.2 * Math.sin(frame * 0.5 + i * 1.7);
        const s = pulse * pose.thruster;
        return (
          <group key={`pod${i}`} position={[px, 0.16, pz]} rotation={[0, 0, side * -0.4887]}>
            <mesh geometry={geo.podRing} material={mats.gunmetal} rotation={[Math.PI / 2, 0, 0]} />
            <mesh
              geometry={geo.podHub}
              material={mats.gold}
              rotation={[0, 0, frame * (0.12 + i * 0.01)]}
            />
            <group position={[0, -0.3, 0]}>
              <mesh geometry={geo.coreCone} material={mats.cyanLight} rotation={[Math.PI, 0, 0]} scale={[s, s, s]} />
              <mesh geometry={geo.glowCone} material={mats.plasma} position={[0, -0.14, 0]} rotation={[Math.PI, 0, 0]} scale={[s, s, s]} />
            </group>
          </group>
        );
      })}

      {/* Twin lathe-built gold/gunmetal rear turbo nozzles */}
      {[-0.42, 0.42].map((nx, i) => (
        <group key={`noz${i}`} position={[nx, 0.34, 2.42]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh geometry={geo.nozzle} material={mats.gold} />
          <mesh geometry={geo.nozzleInner} material={mats.dark} position={[0, 0.5, 0]} rotation={[-Math.PI / 2, 0, 0]} />
          <mesh
            geometry={geo.nozzleInner}
            material={mats.cyanLight}
            position={[0, 0.46, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={[pose.thruster * 0.8, pose.thruster * 0.8, 1]}
          />
        </group>
      ))}

      {/* Detachable rear spoiler wing: tumbles back into the harvester at 810 */}
      <group position={[0, attached ? 0.95 : wingY, attached ? 2.45 : wingZ]} rotation={[wingRotX, 0, wingT * 0.8]}>
        <mesh geometry={geo.spoilerWing} material={mats.hullBright}>
          <Edges color="#67e8f9" threshold={20} />
        </mesh>
        <mesh geometry={geo.spoilerPost} material={mats.gunmetal} position={[-0.7, -0.18, 0]} />
        <mesh geometry={geo.spoilerPost} material={mats.gunmetal} position={[0.7, -0.18, 0]} />
      </group>
    </group>
  );
}

// ---------- Crimson Harvester (villain) ----------

export function CrimsonHarvesterRig({ frame }: { frame: number }) {
  const pose = getHarvesterPose(frame);

  const geo = useMemo(() => {
    const plowShape = new THREE.Shape();
    plowShape.moveTo(-3.1, 0);
    plowShape.lineTo(0, -1.9);
    plowShape.lineTo(3.1, 0);
    plowShape.lineTo(2.5, 0.75);
    plowShape.lineTo(0, -0.7);
    plowShape.lineTo(-2.5, 0.75);
    plowShape.closePath();
    const plow = new THREE.ExtrudeGeometry(plowShape, {
      depth: 0.55,
      bevelEnabled: true,
      bevelSize: 0.08,
      bevelThickness: 0.06,
      bevelSegments: 1,
      steps: 1,
    });
    plow.rotateX(-Math.PI / 2);

    return {
      plow,
      hull: new THREE.BoxGeometry(5.2, 1.6, 10.8),
      chassis: new THREE.BoxGeometry(4.4, 0.9, 8.8),
      cabin: new THREE.BoxGeometry(3.9, 1.8, 4.4),
      cabinTrim: new THREE.BoxGeometry(4.05, 0.26, 4.55),
      armor: new THREE.BoxGeometry(0.4, 1.1, 8.6),
      roofDeck: new THREE.BoxGeometry(3.3, 0.24, 3.4),
      wheel: new THREE.CylinderGeometry(0.92, 0.92, 0.62, 10),
      wheelHub: new THREE.CylinderGeometry(0.36, 0.36, 0.68, 8),
      spike: new THREE.ConeGeometry(0.3, 1.15, 5),
      barrel: new THREE.BoxGeometry(0.2, 0.2, 2.3),
      turretBase: new THREE.CylinderGeometry(0.62, 0.72, 0.42, 8),
      muzzle: new THREE.SphereGeometry(0.14, 6, 5),
      slit: new THREE.BoxGeometry(0.62, 0.16, 0.08),
      stack: new THREE.CylinderGeometry(0.17, 0.22, 1.1, 6),
      searchlight: new THREE.ConeGeometry(1.15, 9.0, 12, 1, true),
      launcher: new THREE.CylinderGeometry(0.26, 0.34, 1.1, 8),
      launcherRing: new THREE.TorusGeometry(0.34, 0.06, 6, 12),
      harpoonHead: new THREE.ConeGeometry(0.16, 0.6, 5),
    };
  }, []);

  const mats = useMemo(
    () => ({
      iron: new THREE.MeshStandardMaterial({ color: '#1c1917', flatShading: true, roughness: 0.78, metalness: 0.55 }),
      ironLight: new THREE.MeshStandardMaterial({ color: '#292524', flatShading: true, roughness: 0.7, metalness: 0.5 }),
      crimson: new THREE.MeshStandardMaterial({ color: '#dc2626', flatShading: true, roughness: 0.5, metalness: 0.35 }),
      crimsonDark: new THREE.MeshStandardMaterial({ color: '#7f1d1d', flatShading: true, roughness: 0.6, metalness: 0.3 }),
      redGlow: new THREE.MeshBasicMaterial({ color: '#ef4444', toneMapped: false }),
      redSlit: new THREE.MeshBasicMaterial({ color: '#f87171', toneMapped: false }),
      beam: new THREE.MeshBasicMaterial({
        color: '#ef4444',
        toneMapped: false,
        transparent: true,
        opacity: 0.1,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      steel: new THREE.MeshStandardMaterial({ color: '#57534e', flatShading: true, roughness: 0.5, metalness: 0.7 }),
    }),
    [],
  );

  const turretAngle = Math.sin(frame * 0.045) * 0.5;
  const beamSweep = Math.sin(frame * 0.035) * 0.22;

  return (
    <group position={[0, pose.y, pose.z]} rotation={[pose.rotX, 0, pose.rotZ]} visible={pose.visible}>
      {/* Hull + chassis + side armor plates */}
      <mesh geometry={geo.hull} material={mats.iron} position={[0, 1.5, 0]} />
      <mesh geometry={geo.chassis} material={mats.ironLight} position={[0, 0.9, 0]} />
      <mesh geometry={geo.armor} material={mats.crimsonDark} position={[-2.45, 1.6, 0]} />
      <mesh geometry={geo.armor} material={mats.crimsonDark} position={[2.45, 1.6, 0]} />

      {/* Spiked V ram plow at the front (-z) */}
      <group position={[0, 0.85, -5.75]}>
        <mesh geometry={geo.plow} material={mats.crimson} position={[0, 0.45, 0]} />
        <mesh geometry={geo.plow} material={mats.iron} position={[0, 0.32, 0.05]} scale={[0.94, 0.9, 0.94]} />
        {[-2.4, -1.2, 0, 1.2, 2.4].map((sx, i) => (
          <mesh
            key={`spike${i}`}
            geometry={geo.spike}
            material={mats.steel}
            position={[sx, 0.6, -1.05 + Math.abs(sx) * 0.12]}
            rotation={[-Math.PI / 2 - 0.15, 0, 0]}
          />
        ))}
      </group>

      {/* Armored cabin with glowing crimson window slits */}
      <mesh geometry={geo.cabin} material={mats.iron} position={[0, 2.95, 0.5]} />
      <mesh geometry={geo.cabinTrim} material={mats.crimson} position={[0, 3.78, 0.5]} />
      <mesh geometry={geo.roofDeck} material={mats.ironLight} position={[0, 4.0, 0.6]} />
      {[-0.55, 0, 0.55].map((sy, i) => (
        <group key={`slit${i}`}>
          <mesh geometry={geo.slit} material={mats.redSlit} position={[-1.2 + i * 1.2, 3.25, -1.72]} />
          <mesh geometry={geo.slit} material={mats.redSlit} position={[-1.2 + i * 1.2, 3.05, -1.72]} scale={[0.8, 0.6, 1]} />
        </group>
      ))}

      {/* Twin roof plasma turrets */}
      {[-1.0, 1.0].map((tx, i) => (
        <group key={`turret${i}`} position={[tx, 4.3, 0.3]} rotation={[0, turretAngle + i * 0.1, 0]}>
          <mesh geometry={geo.turretBase} material={mats.steel} />
          <mesh geometry={geo.barrel} material={mats.iron} position={[0, 0.16, -1.15]} />
          <mesh geometry={geo.barrel} material={mats.iron} position={[0, 0.16, -1.15]} rotation={[0, 0, 0]} scale={[2.0, 1, 1]} />
          <mesh geometry={geo.muzzle} material={mats.redGlow} position={[0, 0.16, -2.3]} />
        </group>
      ))}

      {/* Twin volumetric red searchlight beams sweeping the road */}
      {[-1.25, 1.25].map((bx, i) => (
        <group key={`beam${i}`} position={[bx, 3.9, -1.9]} rotation={[Math.PI / 2 + 0.34, beamSweep * (i === 0 ? -1 : 1), 0]}>
          <mesh geometry={geo.searchlight} material={mats.beam} position={[0, -4.5, 0]} />
          <mesh geometry={geo.muzzle} material={mats.redGlow} position={[0, 0, -0.06]} scale={[2.6, 2.6, 2.6]} />
        </group>
      ))}

      {/* Ten heavy armored wheel pods (5 per side) */}
      {Array.from({ length: 10 }, (_, i) => {
        const side = i < 5 ? -1 : 1;
        const row = i % 5;
        return (
          <group key={`wheel${i}`} position={[side * 2.68, 0.66, -4.0 + row * 2.0]} rotation={[0, 0, Math.PI / 2]}>
            <mesh geometry={geo.wheel} material={mats.iron} />
            <mesh geometry={geo.wheelHub} material={mats.crimson} />
            <mesh geometry={geo.spike} material={mats.steel} position={[0.34, 0, 0]} rotation={[0, 0, -Math.PI / 2]} scale={[1, 0.5, 1]} />
          </group>
        );
      })}

      {/* Exhaust stacks */}
      {[-1.6, 1.6].map((sx, i) => (
        <mesh key={`stack${i}`} geometry={geo.stack} material={mats.steel} position={[sx, 4.6, 1.9]} rotation={[0.18, 0, 0]} />
      ))}

      {/* Front harpoon launcher */}
      <group position={[0, 2.2, -5.3]}>
        <mesh geometry={geo.launcher} material={mats.iron} rotation={[Math.PI / 2, 0, 0]} />
        <mesh geometry={geo.launcherRing} material={mats.redGlow} position={[0, 0, -0.55]} />
        <mesh geometry={geo.harpoonHead} material={mats.steel} position={[0, 0, -0.7]} rotation={[-Math.PI / 2, 0, 0]} />
      </group>
    </group>
  );
}

// ---------- magnetic harpoon tether (585-810) ----------

export function HarpoonTether({ frame }: { frame: number }) {
  const visible = frame >= HARPOON_START && frame < WING_DETACH;
  if (!visible) return null;
  const car = getCarPose(frame);
  const harv = getHarvesterPose(frame);

  const from = new THREE.Vector3(0, harv.y + 2.2, harv.z - 6.0);
  const to = new THREE.Vector3(car.x, car.y + 0.95, 2.45);
  const delta = new THREE.Vector3().subVectors(to, from);
  const len = delta.length();
  const mid = new THREE.Vector3().addVectors(from, to).multiplyScalar(0.5);
  const quat = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    delta.clone().normalize(),
  );
  const wobble = Math.sin(frame * 0.9) * 0.06;

  return (
    <group>
      <mesh position={mid} quaternion={quat} scale={[1, len, 1]}>
        <cylinderGeometry args={[0.055, 0.055, 1, 6]} />
        <meshBasicMaterial color="#ef4444" toneMapped={false} />
      </mesh>
      <mesh position={mid} quaternion={quat} scale={[2.4 + wobble, len, 2.4 + wobble]}>
        <cylinderGeometry args={[0.055, 0.055, 1, 6]} />
        <meshBasicMaterial color="#f87171" toneMapped={false} transparent opacity={0.16} />
      </mesh>
      {/* Crackling energy nodes along the cable */}
      {[0.2, 0.4, 0.6, 0.8].map((p, i) => {
        const pos = new THREE.Vector3().lerpVectors(from, to, p);
        const s = 0.09 + 0.05 * Math.sin(frame * 0.6 + i * 1.7);
        return (
          <mesh key={`node${i}`} position={pos}>
            <sphereGeometry args={[s, 6, 5]} />
            <meshBasicMaterial color="#fecaca" toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
}

// ---------- Mira ----------

export function MiraCharacter({
  frame,
  position,
  waving,
  facing = 0,
}: {
  frame: number;
  position: [number, number, number];
  waving: boolean;
  facing?: number;
}) {
  const geo = useMemo(
    () => ({
      leg: new THREE.CylinderGeometry(0.085, 0.07, 0.72, 6),
      boot: new THREE.BoxGeometry(0.2, 0.14, 0.3),
      torso: new THREE.BoxGeometry(0.44, 0.56, 0.26),
      collar: new THREE.BoxGeometry(0.5, 0.1, 0.3),
      head: new THREE.SphereGeometry(0.17, 10, 8),
      hair: new THREE.SphereGeometry(0.18, 10, 8, 0, Math.PI * 2, 0, 1.5),
      goggle: new THREE.TorusGeometry(0.07, 0.024, 5, 10),
      arm: new THREE.CylinderGeometry(0.055, 0.05, 0.52, 6),
      hand: new THREE.SphereGeometry(0.065, 6, 5),
      pack: new THREE.BoxGeometry(0.3, 0.34, 0.16),
    }),
    [],
  );

  const mats = useMemo(
    () => ({
      jacket: new THREE.MeshStandardMaterial({ color: '#f59e0b', flatShading: true, roughness: 0.72, metalness: 0.05 }),
      jacketTrim: new THREE.MeshStandardMaterial({ color: '#fef3c7', flatShading: true, roughness: 0.65, metalness: 0.05 }),
      pants: new THREE.MeshStandardMaterial({ color: '#1e293b', flatShading: true, roughness: 0.8, metalness: 0.05 }),
      boots: new THREE.MeshStandardMaterial({ color: '#3f2f27', flatShading: true, roughness: 0.85, metalness: 0.05 }),
      skin: new THREE.MeshStandardMaterial({ color: '#e8b48c', flatShading: true, roughness: 0.7, metalness: 0 }),
      hair: new THREE.MeshStandardMaterial({ color: '#3f2418', flatShading: true, roughness: 0.8, metalness: 0 }),
      goggles: new THREE.MeshStandardMaterial({ color: '#0e7490', flatShading: true, roughness: 0.3, metalness: 0.6 }),
    }),
    [],
  );

  const wave = waving ? Math.sin(frame * 0.2) * 0.7 : 0.15;

  return (
    <group position={position} rotation={[0, facing, 0]}>
      <mesh geometry={geo.leg} material={mats.pants} position={[-0.12, 0.36, 0]} />
      <mesh geometry={geo.leg} material={mats.pants} position={[0.12, 0.36, 0]} />
      <mesh geometry={geo.boot} material={mats.boots} position={[-0.12, 0.05, 0.03]} />
      <mesh geometry={geo.boot} material={mats.boots} position={[0.12, 0.05, 0.03]} />
      <mesh geometry={geo.torso} material={mats.jacket} position={[0, 1.0, 0]} />
      <mesh geometry={geo.collar} material={mats.jacketTrim} position={[0, 1.28, 0]} />
      <mesh geometry={geo.pack} material={mats.jacketTrim} position={[0, 1.02, 0.18]} />
      {/* Head + hair + goggles pushed up on the forehead */}
      <mesh geometry={geo.head} material={mats.skin} position={[0, 1.5, 0]} />
      <mesh geometry={geo.hair} material={mats.hair} position={[0, 1.53, 0.01]} />
      <mesh geometry={geo.goggle} material={mats.goggles} position={[-0.085, 1.63, -0.12]} rotation={[0.25, 0, 0]} />
      <mesh geometry={geo.goggle} material={mats.goggles} position={[0.085, 1.63, -0.12]} rotation={[0.25, 0, 0]} />
      {/* Left arm rests; right arm waves */}
      <group position={[-0.3, 1.16, 0]} rotation={[0.2, 0, 0.28]}>
        <mesh geometry={geo.arm} material={mats.jacket} position={[0, -0.22, 0]} />
        <mesh geometry={geo.hand} material={mats.skin} position={[0, -0.48, 0]} />
      </group>
      <group position={[0.3, 1.16, 0]} rotation={[0, 0, waving ? -2.5 + wave : -0.3]}>
        <mesh geometry={geo.arm} material={mats.jacket} position={[0, -0.22, 0]} />
        <mesh geometry={geo.hand} material={mats.skin} position={[0, -0.48, 0]} />
      </group>
    </group>
  );
}

// ---------- molten magma boulders ----------

const BOULDER_PASSES = [300, 340, 380, 430, 470, 520, 560, 620, 690, 760];

export function MoltenBoulders({ frame }: { frame: number }) {
  const tex = useMemo(() => createMoltenLavaTexture(), []);

  const geo = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1, 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      // Deterministic craggy displacement keyed off the vertex position.
      const d =
        1 +
        0.16 * Math.sin(x * 7.3 + y * 4.1) +
        0.11 * Math.sin(y * 9.1 + z * 5.7) +
        0.08 * Math.sin(z * 11.3 + x * 3.3);
      pos.setXYZ(i, x * d, y * d * 0.92, z * d);
    }
    g.computeVertexNormals();
    return g;
  }, []);

  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#3b2a24',
        map: tex,
        emissive: '#ffffff',
        emissiveMap: tex,
        emissiveIntensity: 1.35,
        flatShading: true,
        roughness: 0.88,
        metalness: 0.08,
      }),
    [tex],
  );

  const scroll = storyDist(frame);

  return (
    <group>
      {BOULDER_PASSES.map((pass, i) => {
        const fallStart = pass - 46;
        if (frame < fallStart) return null;
        const z = scroll - storyDist(pass);
        if (z > 42 || z < -160) return null;
        const carX = getCarX(pass);
        const lane = carX > 0 ? -2.7 : 2.7; // always the opposite lane
        const t = frame - fallStart;
        const scale = 0.85 + hash(i * 5.7) * 0.55;
        const y = Math.max(scale * 0.85, 4.4 - t * 0.082);
        return (
          <mesh
            key={`mb${i}`}
            geometry={geo}
            material={mat}
            position={[lane + Math.sin(i * 2.1) * 0.3, y, z]}
            rotation={[t * 0.03 + i, t * 0.021 + i * 1.7, 0.4 * hash(i * 3.1)]}
            scale={[scale, scale * 0.92, scale]}
          />
        );
      })}
    </group>
  );
}

// ---------- thruster dust trails ----------

const DUST_COUNT = 95;
const DUST_LIFE = 48;

export function ThrusterDustClouds({ frame }: { frame: number }) {
  const pose = getCarPose(frame);

  const inst = useMemo(() => {
    const dummy = new THREE.Object3D();
    const dustGeo = new THREE.IcosahedronGeometry(0.45, 0);
    const dustMat = new THREE.MeshStandardMaterial({
      color: '#e5d8d3',
      flatShading: true,
      roughness: 0.95,
      metalness: 0,
      transparent: true,
      opacity: 0.8,
    });
    const dust = new THREE.InstancedMesh(dustGeo, dustMat, DUST_COUNT);
    dust.frustumCulled = false;
    return { dummy, dust };
  }, []);

  const dummy = inst.dummy;
  const burst = frame >= TOUCHDOWN_FRAME && frame < TOUCHDOWN_FRAME + 38;

  for (let i = 0; i < DUST_COUNT; i++) {
    const seed = hash(i * 7.31);
    const seed2 = hash(i * 13.77 + 4.2);
    if (burst) {
      const bp = ((frame - TOUCHDOWN_FRAME) * 1.3 + i * 5.3) % 38;
      const q = bp / 38;
      const ang = seed * Math.PI * 2;
      const rad = 0.7 + q * 6.0 + seed2 * 0.9;
      const s = 0.5 * (0.8 + q * 2.6) * (1 - q * 0.5);
      dummy.position.set(
        Math.cos(ang) * rad,
        -pose.y + 0.7 + q * 1.4,
        Math.sin(ang) * rad * 0.8 + 0.5 + q * 2.4,
      );
      dummy.rotation.set(frame * 0.11 + i, frame * 0.07 + i * 2.1, seed * 3);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      inst.dust.setMatrixAt(i, dummy.matrix);
      continue;
    }
    const pod = i % 4;
    const [px, pz] = POD_OFFSETS[pod];
    const cycle = (frame + i * 9.7) % DUST_LIFE;
    const q = cycle / DUST_LIFE;
    const outward = (px < 0 ? -1 : 1) * (0.25 + q * 1.2 + seed * 0.5);
    const s = 0.45 * (0.55 + q * 1.9) * (q < 0.12 ? q / 0.12 : 1) * (1 - Math.max(0, (q - 0.7) / 0.3) * 0.8);
    dummy.position.set(
      px + outward,
      -0.45 - q * 0.8 + seed2 * 0.25,
      pz + 0.4 + q * (5.6 + seed * 2.4),
    );
    dummy.rotation.set(frame * 0.09 + i * 1.3, frame * 0.06 + i * 2.4, seed * 3.1);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    inst.dust.setMatrixAt(i, dummy.matrix);
  }
  dummy.scale.set(1, 1, 1);
  inst.dust.instanceMatrix.needsUpdate = true;

  return (
    <group position={[pose.x, pose.y, pose.z]}>
      <primitive object={inst.dust} />
    </group>
  );
}
