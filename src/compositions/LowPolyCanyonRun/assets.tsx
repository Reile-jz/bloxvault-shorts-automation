import React, { useMemo } from 'react';
import * as THREE from 'three';
import { interpolate } from 'remotion';

// "low-poly-canyon-run" shared assets: story choreography constants, cached
// procedural canvas textures, the faceted low-poly hover-car rig, and the
// billowing thruster dust clouds. Every transform is a pure function of the
// frame — no Math.random, no Date.now, no useFrame, no effects.

export const FPS = 30;
export const DURATION_FRAMES = 720;

// World scroll speed (units per frame). The car hovers at z = 0 and the
// desert streams toward +z beneath it.
export const SPEED = 0.55;

// Story beats (camera cuts land on these).
export const CUT_FRAMES = [90, 210, 275, 345, 450, 600] as const;
export const LEAP_START = 450;
export const LEAP_END = 600;
export const TOUCHDOWN_FRAME = 600;

const CLAMP = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

function hash(n: number): number {
  const s = Math.sin(n) * 43758.5453123;
  return s - Math.floor(s);
}

// ---------- car choreography ----------

export interface CarPose {
  x: number;
  y: number;
  z: number;
  rotX: number;
  rotZ: number;
  thruster: number; // thruster flare multiplier (1 = cruise)
  airborne: boolean;
}

// Lane line: gentle weave -> center -> left lane -> right lane -> center.
export function getCarX(frame: number): number {
  if (frame < 90) return Math.sin(frame * 0.035) * 0.4;
  if (frame < 210) return interpolate(frame, [90, 130], [Math.sin(89 * 0.035) * 0.4, 0], CLAMP);
  if (frame < 275) return interpolate(frame, [210, 236], [0, -1.6], CLAMP);
  if (frame < 345) return interpolate(frame, [275, 302], [-1.6, 1.6], CLAMP);
  if (frame < 450) return interpolate(frame, [345, 385], [1.6, 0], CLAMP);
  if (frame < 600) return Math.sin(frame * 0.05) * 0.12;
  return 0;
}

export function getCarPose(frame: number): CarPose {
  const x = getCarX(frame);

  // Bank from lateral velocity (pure finite difference of the lane line).
  const dx =
    getCarX(Math.min(frame + 2, DURATION_FRAMES - 1)) -
    getCarX(Math.max(frame - 2, 0));
  let rotZ = Math.max(-0.38, Math.min(0.38, -dx * 1.15));

  // Pitch: nose-up launch at 450, level cruise, soft nose-down descent.
  let rotX = -0.02 + Math.sin(frame * 0.42) * 0.008;
  if (frame >= LEAP_START && frame < 520) {
    rotX = interpolate(frame, [450, 462, 520], [0.28, 0.3, 0.04], CLAMP);
  } else if (frame >= 520 && frame < LEAP_END) {
    rotX = interpolate(frame, [520, 560, 595, LEAP_END], [0.04, -0.14, -0.1, 0], CLAMP);
  }

  // Hover height + suspension bob + parabolic canyon leap.
  let y = 0.55 + Math.sin(frame * 0.42) * 0.08;
  let airborne = false;
  if (frame >= LEAP_START && frame < LEAP_END) {
    const p = (frame - LEAP_START) / (LEAP_END - LEAP_START);
    y = 0.55 + 7.5 * Math.sin(Math.PI * p);
    airborne = p > 0.02 && p < 0.98;
  }

  // Thruster flare: cruise pulse, 2.2x nitro burst at launch, flight burn,
  // touchdown flare.
  let thruster = 1 + 0.15 * Math.sin(frame * 0.5);
  if (frame >= 440 && frame < 480) thruster = Math.max(thruster, 2.2 - (frame - 440) * 0.016);
  else if (frame >= 480 && frame < LEAP_END) thruster = Math.max(thruster, 1.45);
  if (frame >= TOUCHDOWN_FRAME && frame < 626) {
    thruster = Math.max(thruster, 1 + 0.9 * Math.exp(-(frame - TOUCHDOWN_FRAME) / 12));
  }

  return { x, y, z: 0, rotX, rotZ, thruster, airborne };
}

// ---------- cached procedural textures ----------

// Sunset gradient sky: dusk violet -> mauve -> coral -> golden peach, with a
// low warm sun glow at the horizon.
export function createSkyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas context unavailable');
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#4c3575');
  grad.addColorStop(0.4, '#9d5c8c');
  grad.addColorStop(0.7, '#d9777f');
  grad.addColorStop(1, '#f5a962');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);
  // Warm sun glow just above the horizon.
  const sun = ctx.createRadialGradient(256, 448, 8, 256, 448, 190);
  sun.addColorStop(0, 'rgba(255, 228, 184, 0.95)');
  sun.addColorStop(0.35, 'rgba(255, 196, 130, 0.45)');
  sun.addColorStop(1, 'rgba(255, 196, 130, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Desert highway: warm brownish-grey asphalt, dark shoulders, golden dashes.
export function createHighwayTexture(): THREE.CanvasTexture {
  let s = 0x68bc31 | 0;
  const rng = () => {
    s = (Math.imul(s, 1664525) + 1013904223) | 0;
    return ((s >>> 0) / 4294967296);
  };
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas context unavailable');
  ctx.fillStyle = '#5e4947';
  ctx.fillRect(0, 0, 512, 512);
  // Weathered noise.
  for (let i = 0; i < 900; i++) {
    const v = rng();
    ctx.fillStyle = v > 0.5 ? 'rgba(126, 102, 96, 0.16)' : 'rgba(58, 44, 42, 0.16)';
    ctx.fillRect(rng() * 512, rng() * 512, 2 + rng() * 5, 2 + rng() * 3);
  }
  // Dark edge shoulders.
  ctx.fillStyle = '#3f3230';
  ctx.fillRect(0, 0, 34, 512);
  ctx.fillRect(478, 0, 34, 512);
  ctx.fillStyle = '#e8d9c8';
  ctx.fillRect(40, 0, 6, 512); // faded outer line
  ctx.fillRect(466, 0, 6, 512);
  // Golden-yellow dashed center line.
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

// Weathered roadside trail sign panel.
export function createSignTexture(
  line1: string,
  line2: string,
  accent = '#facc15',
): THREE.CanvasTexture {
  let s = 0x1b873f | 0;
  const rng = () => {
    s = (Math.imul(s, 1664525) + 1013904223) | 0;
    return (s >>> 0) / 4294967296;
  };
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas context unavailable');
  ctx.fillStyle = '#2b2130';
  ctx.fillRect(0, 0, 512, 256);
  // Weathering speckle.
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = `rgba(245, 169, 98, ${rng() * 0.08})`;
    ctx.fillRect(rng() * 512, rng() * 256, 2 + rng() * 4, 2 + rng() * 3);
  }
  ctx.strokeStyle = accent;
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 488, 232);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = accent;
  ctx.font = '900 64px "Arial Black", Impact, sans-serif';
  ctx.fillText(line1, 256, line2 ? 100 : 128);
  if (line2) {
    ctx.fillStyle = '#fde68a';
    ctx.font = '900 52px "Arial Black", Impact, sans-serif';
    ctx.fillText(line2, 256, 178);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ---------- the faceted hero hover-car ----------

const POD_OFFSETS: Array<[number, number]> = [
  [-1.15, 1.5],
  [1.15, 1.5],
  [-1.15, -1.5],
  [1.15, -1.5],
];

export function LowPolyHoverCar({ frame }: { frame: number }) {
  const geo = useMemo(() => {
    return {
      hull: new THREE.BoxGeometry(1.9, 0.38, 4.2),
      deck: new THREE.BoxGeometry(1.5, 0.3, 2.3),
      nose: new THREE.BoxGeometry(1.7, 0.3, 1.15),
      cabin: new THREE.BoxGeometry(1.2, 0.34, 1.15),
      driver: new THREE.BoxGeometry(0.52, 0.42, 0.52),
      spoilerWing: new THREE.BoxGeometry(1.95, 0.09, 0.42),
      spoilerPost: new THREE.BoxGeometry(0.1, 0.3, 0.1),
      pod: new THREE.BoxGeometry(0.34, 0.34, 0.72),
      coreCone: new THREE.ConeGeometry(0.16, 0.5, 6),
      glowCone: new THREE.ConeGeometry(0.3, 0.95, 6),
      headlight: new THREE.BoxGeometry(0.28, 0.1, 0.06),
    };
  }, []);

  const mats = useMemo(() => {
    return {
      teal: new THREE.MeshStandardMaterial({ color: '#1d788c', flatShading: true, roughness: 0.55, metalness: 0.25 }),
      tealLight: new THREE.MeshStandardMaterial({ color: '#2596be', flatShading: true, roughness: 0.5, metalness: 0.25 }),
      glass: new THREE.MeshStandardMaterial({ color: '#1e293b', flatShading: true, roughness: 0.15, metalness: 0.6, transparent: true, opacity: 0.92 }),
      driver: new THREE.MeshStandardMaterial({ color: '#d95d39', flatShading: true, roughness: 0.7, metalness: 0.05 }),
      podDark: new THREE.MeshStandardMaterial({ color: '#23282e', flatShading: true, roughness: 0.6, metalness: 0.4 }),
      core: new THREE.MeshBasicMaterial({ color: '#fef9c3', toneMapped: false }),
      glow: new THREE.MeshBasicMaterial({ color: '#fb923c', toneMapped: false, transparent: true, opacity: 0.35, side: THREE.DoubleSide }),
      headlight: new THREE.MeshBasicMaterial({ color: '#fef3c7', toneMapped: false }),
    };
  }, []);

  const pose = getCarPose(frame);

  return (
    <group position={[pose.x, pose.y, pose.z]} rotation={[pose.rotX, 0, pose.rotZ]}>
      {/* Hull: faceted teal coupe silhouette (front = -z) */}
      <mesh geometry={geo.hull} material={mats.teal} position={[0, 0, 0.2]} />
      <mesh geometry={geo.deck} material={mats.tealLight} position={[0, 0.3, 0.45]} />
      {/* Tapered nose wedge */}
      <mesh geometry={geo.nose} material={mats.teal} position={[0, -0.02, -2.15]} rotation={[0.1, 0, 0]} scale={[0.92, 0.9, 1]} />
      {/* Cockpit glass + driver/cargo block */}
      <mesh geometry={geo.cabin} material={mats.glass} position={[0, 0.58, 0.3]} />
      <mesh geometry={geo.driver} material={mats.driver} position={[0, 0.5, 0.75]} />
      {/* Rear spoiler */}
      <mesh geometry={geo.spoilerWing} material={mats.tealLight} position={[0, 0.62, 2.15]} />
      <mesh geometry={geo.spoilerPost} material={mats.podDark} position={[-0.7, 0.45, 2.15]} />
      <mesh geometry={geo.spoilerPost} material={mats.podDark} position={[0.7, 0.45, 2.15]} />
      {/* Headlights */}
      <mesh geometry={geo.headlight} material={mats.headlight} position={[-0.55, -0.05, -2.68]} />
      <mesh geometry={geo.headlight} material={mats.headlight} position={[0.55, -0.05, -2.68]} />

      {/* 4 outward-tilted hover pods (28 deg camber) + pulsing thruster cones */}
      {POD_OFFSETS.map(([px, pz], i) => {
        const side = px < 0 ? -1 : 1;
        const pulse = 1 + 0.22 * Math.sin(frame * 0.5 + i * 1.7);
        const scale = pulse * pose.thruster;
        return (
          <group key={`pod${i}`} position={[px, -0.18, pz]} rotation={[0, 0, side * -0.4887]}>
            <mesh geometry={geo.pod} material={mats.podDark} />
            <group position={[0, -0.32, 0]}>
              <mesh geometry={geo.coreCone} material={mats.core} rotation={[Math.PI, 0, 0]} scale={[scale, scale, scale]} />
              <mesh geometry={geo.glowCone} material={mats.glow} position={[0, -0.12, 0]} rotation={[Math.PI, 0, 0]} scale={[scale, scale, scale]} />
            </group>
          </group>
        );
      })}
    </group>
  );
}

// ---------- billowing low-poly thruster dust clouds ----------

const DUST_COUNT = 95;
const DUST_LIFE = 48; // frames per puff cycle

export function ThrusterDustClouds({ frame, pose }: { frame: number; pose: CarPose }) {
  const inst = useMemo(() => {
    const dummy = new THREE.Object3D();
    const dustGeo = new THREE.IcosahedronGeometry(0.45, 0);
    const dustMat = new THREE.MeshStandardMaterial({
      color: '#e5d8d3',
      flatShading: true,
      roughness: 0.95,
      metalness: 0,
      transparent: true,
      opacity: 0.85,
    });
    const dust = new THREE.InstancedMesh(dustGeo, dustMat, DUST_COUNT);
    dust.frustumCulled = false;
    return { dummy, dust };
  }, []);

  const dummy = inst.dummy;
  // Touchdown burst window: dust erupts from the ground plane.
  const burst = frame >= TOUCHDOWN_FRAME && frame < TOUCHDOWN_FRAME + 34;

  for (let i = 0; i < DUST_COUNT; i++) {
    const seed = hash(i * 7.31);
    const seed2 = hash(i * 13.77 + 4.2);
    if (burst) {
      // Ground burst: ring of tumbling clouds around the touchdown point
      // (ground is at y = -pose.y in car-local space).
      const bp = ((frame - TOUCHDOWN_FRAME) * 1.4 + i * 5.3) % 34;
      const q = bp / 34;
      const ang = seed * Math.PI * 2;
      const rad = 0.6 + q * 5.2 + seed2 * 0.8;
      const s = 0.45 * (0.8 + q * 2.4) * (1 - q * 0.55);
      dummy.position.set(
        Math.cos(ang) * rad,
        -pose.y + 0.25 + q * 1.1,
        Math.sin(ang) * rad * 0.8 + 0.5 + q * 2.2,
      );
      dummy.rotation.set(frame * 0.11 + i, frame * 0.07 + i * 2.1, seed * 3);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      inst.dust.setMatrixAt(i, dummy.matrix);
      continue;
    }
    // Cruise/exhaust puffs: cycle under the 4 pods, streaming backward (+z).
    const pod = i % 4;
    const [px, pz] = POD_OFFSETS[pod];
    const cycle = (frame * 1 + i * 9.7) % DUST_LIFE;
    const q = cycle / DUST_LIFE;
    const outward = (px < 0 ? -1 : 1) * (0.25 + q * 1.15 + seed * 0.5);
    const s = 0.45 * (0.55 + q * 1.9) * (q < 0.12 ? q / 0.12 : 1) * (1 - Math.max(0, (q - 0.7) / 0.3) * 0.8);
    dummy.position.set(
      px + outward,
      -0.55 - q * 0.75 + seed2 * 0.25,
      pz + 0.4 + q * (5.4 + seed * 2.2),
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
