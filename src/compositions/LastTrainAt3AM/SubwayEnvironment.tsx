import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Easing, interpolate } from 'remotion';
import {
  CLAMP,
  DOORS_OPEN_FRAME,
  DOORS_SLAM_FRAME,
  EYES_APPEAR_FRAME,
  KNOCK_FRAMES,
  LED_FLIP_FRAME,
  SHOT1_END,
} from './timeline';
import {
  createClockTexture,
  createLedTexture,
  createPlatformTexture,
  createSafetyStripTexture,
  createSteelTextures,
  createTreadPlateTextures,
  createTrimTexture,
} from './textures';

// Deterministic subway car + tunnel + void station. Every transform is a pure
// function of the frame; instanced meshes are created once in useMemo and
// mutated in the render body (needsUpdate set every frame). No refs, no
// effects, no useFrame, no randomness.

function hash(n: number): number {
  const s = Math.sin(n) * 43758.5453123;
  return s - Math.floor(s);
}

// Wall slot centers along z (car spans -13.5..13.5).
const SLOT_Z = [-12, -9, -6, -3, 0, 3, 6, 9, 12];
const SEAT_Z = [-12, -6, 0, 6];
const POLE_Z = [-10, -4, 2];
const STRAP_Z = [-10.5, -7.5, -4.5, -1.5, 1.5, 4.5, 7.5];
const FLUOR_Z = [-9, -3, 3, 9];
const COLUMN_Z = [0, 4, 12, 16, 20];

interface SubwayEnvironmentProps {
  frame: number;
}

export function SubwayEnvironment({ frame }: SubwayEnvironmentProps) {
  // --- PBR textures (created once) ---
  const tex = useMemo(() => {
    const steel = createSteelTextures();
    const tread = createTreadPlateTextures();
    return {
      steelMap: steel.map,
      steelRough: steel.roughnessMap,
      steelBump: steel.bumpMap,
      treadMap: tread.map,
      treadRough: tread.roughnessMap,
      treadBump: tread.bumpMap,
      trim: createTrimTexture(),
      platform: createPlatformTexture(),
      safety: createSafetyStripTexture(),
      led259: createLedTexture(false),
      led300: createLedTexture(true),
      clock259: createClockTexture(false),
      clock300: createClockTexture(true),
    };
  }, []);

  // --- Shared geometry ---
  const geo = useMemo(() => {
    const wallPanel = new THREE.BoxGeometry(0.14, 1.05, 2.4);
    const wallUpper = new THREE.BoxGeometry(0.14, 0.5, 2.4);
    const pillar = new THREE.BoxGeometry(0.6, 2.6, 0.22);
    const glass = new THREE.PlaneGeometry(2.2, 0.95);
    const seat = new THREE.BoxGeometry(0.5, 0.16, 2.2);
    const seatBack = new THREE.BoxGeometry(0.12, 0.6, 2.2);
    const seatLeg = new THREE.BoxGeometry(0.4, 0.38, 0.12);
    const pole = new THREE.CylinderGeometry(0.045, 0.045, 2.6, 10);
    const strapPad = new THREE.BoxGeometry(0.16, 0.22, 0.05);
    const strapLoop = new THREE.TorusGeometry(0.06, 0.016, 8, 16);
    const fluor = new THREE.BoxGeometry(1.7, 0.07, 0.2);
    const fluorHousing = new THREE.BoxGeometry(1.9, 0.1, 0.34);
    const rib = new THREE.BoxGeometry(4.4, 0.1, 0.14);
    const doorPanel = new THREE.BoxGeometry(0.1, 2.55, 1.2);
    const doorWindow = new THREE.PlaneGeometry(0.7, 0.9);
    const suitcase = new THREE.BoxGeometry(0.52, 0.56, 0.36);
    const suitcaseHandle = new THREE.BoxGeometry(0.24, 0.08, 0.06);
    const ledFrame = new THREE.BoxGeometry(2.56, 0.72, 0.1);
    const ledPlane = new THREE.PlaneGeometry(2.4, 0.6);
    const platformFloor = new THREE.BoxGeometry(8.2, 0.4, 32);
    const safetyStrip = new THREE.BoxGeometry(0.55, 0.42, 32);
    const column = new THREE.BoxGeometry(0.7, 3.6, 0.7);
    const neonStrip = new THREE.BoxGeometry(0.09, 2.7, 0.09);
    const stationWall = new THREE.BoxGeometry(0.4, 4.2, 32);
    const pylon = new THREE.BoxGeometry(0.5, 3.2, 0.5);
    const clockPlane = new THREE.PlaneGeometry(1.15, 1.15);
    const rearWall = new THREE.BoxGeometry(4.4, 2.6, 0.2);
    const rearDoor = new THREE.BoxGeometry(0.9, 2.1, 0.12);
    const tunnelWall = new THREE.BoxGeometry(0.3, 3.4, 68);
    const tunnelPillar = new THREE.BoxGeometry(0.55, 3.3, 0.8);
    const strobe = new THREE.BoxGeometry(0.3, 0.3, 0.3);
    return {
      wallPanel, wallUpper, pillar, glass, seat, seatBack, seatLeg, pole,
      strapPad, strapLoop, fluor, fluorHousing, rib, doorPanel, doorWindow,
      suitcase, suitcaseHandle, ledFrame, ledPlane, platformFloor,
      safetyStrip, column, neonStrip, stationWall, pylon, clockPlane,
      rearWall, rearDoor, tunnelWall, tunnelPillar, strobe,
    };
  }, []);

  // --- Shared materials ---
  const mat = useMemo(() => {
    return {
      steel: new THREE.MeshStandardMaterial({
        map: null, roughness: 0.35, metalness: 0.75,
      }),
      tread: new THREE.MeshStandardMaterial({
        roughness: 0.55, metalness: 0.65,
      }),
      trim: new THREE.MeshStandardMaterial({ map: null, roughness: 0.6, metalness: 0.3 }),
      glass: new THREE.MeshStandardMaterial({
        color: '#0e1526', roughness: 0.12, metalness: 0.7,
        transparent: true, opacity: 0.15, side: THREE.DoubleSide,
      }),
      seat: new THREE.MeshStandardMaterial({ color: '#3b4666', roughness: 0.85, metalness: 0.05 }),
      poleMetal: new THREE.MeshStandardMaterial({ color: '#b7c1cf', roughness: 0.25, metalness: 0.9 }),
      fluorHousing: new THREE.MeshStandardMaterial({ color: '#39404f', roughness: 0.5, metalness: 0.6 }),
      doorMetal: new THREE.MeshStandardMaterial({ color: '#77828f', roughness: 0.4, metalness: 0.75 }),
      suitcase: new THREE.MeshStandardMaterial({ color: '#7f1d1d', roughness: 0.6, metalness: 0.15 }),
      suitcaseTrim: new THREE.MeshStandardMaterial({ color: '#2a1616', roughness: 0.7, metalness: 0.1 }),
      ledBezel: new THREE.MeshStandardMaterial({ color: '#12151f', roughness: 0.5, metalness: 0.7 }),
      led: new THREE.MeshBasicMaterial({ map: null, toneMapped: false, side: THREE.DoubleSide }),
      clock: new THREE.MeshBasicMaterial({ map: null, toneMapped: false, side: THREE.DoubleSide }),
      platform: new THREE.MeshStandardMaterial({ map: null, roughness: 0.9, metalness: 0.05 }),
      safety: new THREE.MeshStandardMaterial({ map: null, roughness: 0.7, metalness: 0.1 }),
      concrete: new THREE.MeshStandardMaterial({ color: '#3a4152', roughness: 0.95, metalness: 0.02 }),
      neonMagenta: new THREE.MeshBasicMaterial({ color: '#e879f9', toneMapped: false }),
      neonCyan: new THREE.MeshBasicMaterial({ color: '#22d3ee', toneMapped: false }),
      stationWall: new THREE.MeshStandardMaterial({ color: '#0a0d18', roughness: 0.95, metalness: 0.05 }),
      tunnelDark: new THREE.MeshStandardMaterial({ color: '#05070d', roughness: 1, metalness: 0 }),
      tunnelPillar: new THREE.MeshStandardMaterial({ color: '#0b0e18', roughness: 0.9, metalness: 0.2 }),
      strobeRed: new THREE.MeshBasicMaterial({ color: '#ff1e27', toneMapped: false }),
      dust: new THREE.MeshBasicMaterial({ color: '#9db7ff', toneMapped: false, transparent: true, opacity: 0.55 }),
    };
  }, []);

  // Wire the canvas maps into their materials once.
  useMemo(() => {
    mat.steel.map = tex.steelMap;
    mat.steel.roughnessMap = tex.steelRough;
    mat.steel.bumpMap = tex.steelBump;
    mat.steel.bumpScale = 0.6;
    mat.tread.map = tex.treadMap;
    mat.tread.roughnessMap = tex.treadRough;
    mat.tread.bumpMap = tex.treadBump;
    mat.tread.bumpScale = 0.5;
    mat.trim.map = tex.trim;
    mat.platform.map = tex.platform;
    mat.safety.map = tex.safety;
    for (const m of Object.values(mat)) m.needsUpdate = true;
  }, [mat, tex]);

  // Four fluorescent tube materials (independently flickered).
  const fluorMats = useMemo(
    () =>
      [0, 1, 2, 3].map(
        () =>
          new THREE.MeshStandardMaterial({
            color: '#f4f8ff',
            emissive: new THREE.Color('#dfe9ff'),
            emissiveIntensity: 1.4,
            toneMapped: false,
          }),
      ),
    [],
  );

  // --- Instanced meshes (tunnel pillars, red strobes, station dust) ---
  const inst = useMemo(() => {
    let s = 0x9e3779b9 >>> 0;
    const rng = () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
    const dummy = new THREE.Object3D();

    const tunnel = new THREE.InstancedMesh(geo.tunnelPillar, mat.tunnelPillar, 24);
    tunnel.frustumCulled = false;

    const strobes = new THREE.InstancedMesh(geo.strobe, mat.strobeRed, 8);
    strobes.frustumCulled = false;

    const dust = new THREE.InstancedMesh(geo.strobe, mat.dust, 40);
    dust.frustumCulled = false;
    const dustSeed: Array<[number, number, number, number]> = [];
    for (let i = 0; i < 40; i++) {
      dustSeed.push([
        2.8 + rng() * 6.6, // x
        0.4 + rng() * 2.6, // y
        2 + rng() * 14, // z
        rng() * Math.PI * 2, // phase
      ]);
    }

    return { dummy, tunnel, strobes, dust, dustSeed };
  }, [geo, mat]);

  // --- Derived per-frame values ---
  const ledTex = frame >= LED_FLIP_FRAME ? tex.led300 : tex.led259;
  const clockTex = frame >= 630 ? tex.clock300 : tex.clock259;

  // Side door slide: burst open at DOORS_OPEN_FRAME, slam shut at DOORS_SLAM_FRAME.
  const openP = interpolate(frame, [DOORS_OPEN_FRAME, DOORS_OPEN_FRAME + 8], [0, 1], {
    ...CLAMP,
    easing: Easing.out(Easing.cubic),
  });
  const slamP = interpolate(frame, [DOORS_SLAM_FRAME - 6, DOORS_SLAM_FRAME], [1, 0], {
    ...CLAMP,
    easing: Easing.in(Easing.quad),
  });
  const doorOffset = Math.min(openP, slamP) * 1.15;

  // Light intensities (all deterministic).
  const flickBase = 0.78 + 0.22 * hash(Math.floor(frame * 0.5) * 7.13);
  const brownout =
    (frame >= 128 && frame < 142) || (frame >= 322 && frame < 340) ? 0.35 : 1;
  const interiorI = 16 * flickBase * brownout;

  let redI = 1.1;
  if (frame < SHOT1_END) redI += 2.4;
  redI += 6 * Math.exp(-((frame - LED_FLIP_FRAME) ** 2) / 14);
  for (const k of KNOCK_FRAMES) redI += 5 * Math.exp(-((frame - k) ** 2) / 10);
  if (frame >= EYES_APPEAR_FRAME && frame < EYES_APPEAR_FRAME + 20) {
    redI += 2.5 * (1 - (frame - EYES_APPEAR_FRAME) / 20);
  }

  const stationFade = interpolate(frame, [465, 495], [0, 1], CLAMP);
  const stationVisible = frame >= 458;

  // --- Instanced matrix updates (render body, deterministic) ---
  const dummy = inst.dummy;
  const scroll = ((frame * 0.75) % 68 + 68) % 68;
  for (let i = 0; i < 24; i++) {
    const side = i < 12 ? -1 : 1;
    const k = i % 12;
    const z = (((-34 + k * 6.8 - scroll) % 68) + 68) % 68 - 34;
    dummy.position.set(side * 3.35, 1.65, z);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    inst.tunnel.setMatrixAt(i, dummy.matrix);
  }
  inst.tunnel.instanceMatrix.needsUpdate = true;

  for (let i = 0; i < 8; i++) {
    const side = i < 4 ? -1 : 1;
    const k = i % 4;
    const z = (((-34 + k * 17 - scroll * 1.02) % 68) + 68) % 68 - 34;
    dummy.position.set(side * 3.7, 2.35, z);
    dummy.updateMatrix();
    inst.strobes.setMatrixAt(i, dummy.matrix);
  }
  inst.strobes.instanceMatrix.needsUpdate = true;

  if (frame >= 458) {
    for (let i = 0; i < 40; i++) {
      const [bx, by, bz, ph] = inst.dustSeed[i];
      dummy.position.set(
        bx + Math.sin(frame * 0.021 + ph) * 0.35,
        by + Math.sin(frame * 0.045 + ph * 2) * 0.22,
        bz + Math.cos(frame * 0.017 + ph) * 0.3,
      );
      const sc = 0.035 + 0.025 * hash(i * 3.1 + ph);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      inst.dust.setMatrixAt(i, dummy.matrix);
    }
    dummy.scale.set(1, 1, 1);
    inst.dust.instanceMatrix.needsUpdate = true;
  }

  // Fluorescent flicker (per-strip deterministic).
  fluorMats.forEach((m, i) => {
    const f = 0.72 + 0.28 * hash(Math.floor(frame * 0.5) * 7.13 + i * 13.7);
    m.emissiveIntensity = 1.5 * f * brownout;
  });

  return (
    <group>
      {/* ===================== TRAIN CAR ===================== */}
      {/* Floor */}
      <mesh geometry={geo.wallPanel} material={mat.tread} position={[0, -0.2, 0]} scale={[31, 0.4, 82]} />
      {/* Ceiling */}
      <mesh geometry={geo.wallPanel} material={mat.steel} position={[0, 2.62, 0]} scale={[31, 0.24, 82]} />
      {/* Ceiling ribs */}
      {[-12, -9, -6, -3, 0, 3, 6, 9, 12].map((z) => (
        <mesh key={`rib${z}`} geometry={geo.rib} material={mat.trim} position={[0, 2.5, z]} />
      ))}

      {/* Side walls: slot panels, glass, pillars */}
      {[-1, 1].map((side) =>
        SLOT_Z.map((z) => {
          const isExit = side === 1 && z === 9;
          if (isExit) return null; // opening for the platform doors
          return (
            <group key={`wall${side}_${z}`} position={[side * 2.2, 0, z]}>
              <mesh geometry={geo.wallPanel} material={mat.steel} position={[0, 0.525, 0]} />
              <mesh geometry={geo.glass} material={mat.glass} position={[0, 1.575, 0]} rotation={[0, Math.PI / 2, 0]} />
              <mesh geometry={geo.wallUpper} material={mat.steel} position={[0, 2.35, 0]} />
              <mesh geometry={geo.pillar} material={mat.trim} position={[0, 1.3, -1.35]} />
            </group>
          );
        }),
      )}
      {/* End pillars at the car corners */}
      {[-1, 1].map((side) =>
        [-13.5, 13.5].map((z) => (
          <mesh key={`cp${side}_${z}`} geometry={geo.pillar} material={mat.trim} position={[side * 2.2, 1.3, z]} />
        )),
      )}

      {/* End walls (rear +x? no: rear = -z) */}
      <mesh geometry={geo.rearWall} material={mat.steel} position={[0, 1.3, -13.5]} rotation={[0, Math.PI / 2, 0]} />
      {/* Rear sliding doors (decorative, closed — the entity phases through) */}
      <mesh geometry={geo.rearDoor} material={mat.doorMetal} position={[-0.5, 1.05, -13.38]} />
      <mesh geometry={geo.rearDoor} material={mat.doorMetal} position={[0.5, 1.05, -13.38]} />
      <mesh geometry={geo.doorWindow} material={mat.glass} position={[-0.5, 1.6, -13.3]} />
      <mesh geometry={geo.doorWindow} material={mat.glass} position={[0.5, 1.6, -13.3]} />
      {/* Front end wall (+z, toward driver cab) */}
      <mesh geometry={geo.rearWall} material={mat.steel} position={[0, 1.3, 13.5]} rotation={[0, Math.PI / 2, 0]} />

      {/* Side exit doors (+x, z 8.4..10.4): two sliding panels */}
      <mesh
        geometry={geo.doorPanel}
        material={mat.doorMetal}
        position={[2.2, 1.28, 8.4 - doorOffset]}
      />
      <mesh
        geometry={geo.doorPanel}
        material={mat.doorMetal}
        position={[2.2, 1.28, 9.6 + doorOffset]}
      />
      <mesh geometry={geo.doorWindow} material={mat.glass} position={[2.14, 1.6, 8.4 - doorOffset]} rotation={[0, Math.PI / 2, 0]} />
      <mesh geometry={geo.doorWindow} material={mat.glass} position={[2.14, 1.6, 9.6 + doorOffset]} rotation={[0, Math.PI / 2, 0]} />
      {/* Door frame columns */}
      <mesh geometry={geo.pillar} material={mat.trim} position={[2.2, 1.3, 7.5]} />
      <mesh geometry={geo.pillar} material={mat.trim} position={[2.2, 1.3, 10.5]} />

      {/* LED route sign */}
      <mesh geometry={geo.ledFrame} material={mat.ledBezel} position={[0, 2.32, -7.2]} />
      <mesh geometry={geo.ledPlane} position={[0, 2.32, -7.13]}>
        <meshBasicMaterial map={ledTex} toneMapped={false} />
      </mesh>
      <mesh geometry={geo.ledPlane} position={[0, 2.32, -7.27]} rotation={[0, Math.PI, 0]}>
        <meshBasicMaterial map={ledTex} toneMapped={false} />
      </mesh>

      {/* Seats */}
      {[-1, 1].map((side) =>
        SEAT_Z.map((z) => (
          <group key={`seat${side}_${z}`} position={[side * 1.78, 0, z]}>
            <mesh geometry={geo.seat} material={mat.seat} position={[0, 0.5, 0]} />
            <mesh geometry={geo.seatBack} material={mat.seat} position={[side * 0.24, 0.85, 0]} />
            <mesh geometry={geo.seatLeg} material={mat.poleMetal} position={[0, 0.2, -0.9]} />
            <mesh geometry={geo.seatLeg} material={mat.poleMetal} position={[0, 0.2, 0.9]} />
          </group>
        )),
      )}

      {/* Grab poles + hanging straps */}
      {POLE_Z.map((z) => (
        <mesh key={`pole${z}`} geometry={geo.pole} material={mat.poleMetal} position={[0, 1.3, z]} rotation={[Math.PI / 2, 0, 0]} />
      ))}
      {/* Ceiling rail */}
      <mesh geometry={geo.pole} material={mat.poleMetal} position={[0, 2.18, 0]} rotation={[0, 0, Math.PI / 2]} scale={[13, 0.8, 0.8]} />
      {STRAP_Z.map((z) => (
        <group key={`strap${z}`} position={[0, 2.05, z]}>
          <mesh geometry={geo.strapLoop} material={mat.poleMetal} position={[0, -0.12, 0]} rotation={[Math.PI / 2, 0, 0]} />
          <mesh geometry={geo.strapPad} material={mat.suitcaseTrim} position={[0, -0.3, 0]} />
        </group>
      ))}

      {/* Suitcase (vault obstacle) */}
      <group position={[0.55, 0.28, 5.5]} rotation={[0, 0.35, 0]}>
        <mesh geometry={geo.suitcase} material={mat.suitcase} />
        <mesh geometry={geo.suitcaseHandle} material={mat.suitcaseTrim} position={[0, 0.32, 0]} />
      </group>

      {/* Fluorescent tubes + housings */}
      {FLUOR_Z.map((z, i) => (
        <group key={`fluor${z}`} position={[0, 2.56, z]}>
          <mesh geometry={geo.fluorHousing} material={mat.fluorHousing} />
          <mesh geometry={geo.fluor} material={fluorMats[i]} position={[0, -0.06, 0]} />
        </group>
      ))}

      {/* ===================== TUNNEL (through the windows) ===================== */}
      <primitive object={inst.tunnel} />
      <primitive object={inst.strobes} />
      {/* Far tunnel walls */}
      <mesh geometry={geo.tunnelWall} material={mat.tunnelDark} position={[-4.6, 1.7, 0]} />
      <mesh geometry={geo.tunnelWall} material={mat.tunnelDark} position={[4.6, 1.7, 0]} />

      {/* ===================== VOID STATION (frame 458+) ===================== */}
      <group visible={stationVisible}>
        <mesh geometry={geo.platformFloor} material={mat.platform} position={[6.3, -0.2, 8]} />
        <mesh geometry={geo.safetyStrip} material={mat.safety} position={[2.5, -0.19, 8]} />
        <mesh geometry={geo.stationWall} material={mat.stationWall} position={[10.4, 2.1, 8]} />
        {COLUMN_Z.map((z, i) => (
          <group key={`col${z}`} position={[5.6, 0, z]}>
            <mesh geometry={geo.column} material={mat.concrete} position={[0, 1.8, 0]} />
            <mesh
              geometry={geo.neonStrip}
              material={i % 2 === 0 ? mat.neonMagenta : mat.neonCyan}
              position={[-0.4, 1.7, 0]}
            />
          </group>
        ))}
        {/* Digital clock pylon */}
        <mesh geometry={geo.pylon} material={mat.concrete} position={[6.9, 1.6, 8.9]} />
        <mesh geometry={geo.clockPlane} position={[6.9, 2.55, 9.17]}>
          <meshBasicMaterial map={clockTex} toneMapped={false} />
        </mesh>
        <mesh geometry={geo.clockPlane} position={[6.9, 2.55, 8.63]} rotation={[0, Math.PI, 0]}>
          <meshBasicMaterial map={clockTex} toneMapped={false} />
        </mesh>
        {/* Floating dust / sparks */}
        <primitive object={inst.dust} />
      </group>

      {/* ===================== LIGHTING ===================== */}
      <hemisphereLight intensity={0.65} color="#8ea2c8" groundColor="#090d1a" />
      <pointLight position={[0, 2.4, -6]} intensity={interiorI} distance={11} decay={2} color="#dfe8ff" />
      <pointLight position={[0, 2.4, 4]} intensity={interiorI * 0.9} distance={11} decay={2} color="#dfe8ff" />
      {/* Cyan fill on the protagonist's face side */}
      <pointLight position={[-1.8, 1.8, -2]} intensity={3.5 * brownout} distance={8} decay={2} color="#38bdf8" />
      {/* Crimson accent: LED flip impact, knocks, entity eyes */}
      <pointLight position={[1.9, 1.6, -5.8]} intensity={redI} distance={9} decay={2} color="#ff1e27" />
      {/* Void station neon (fade in) */}
      <pointLight
        position={[4.5, 2.6, 8]}
        intensity={10 * stationFade}
        distance={12}
        decay={2}
        color="#e879f9"
      />
      <pointLight
        position={[8.5, 2.4, 10]}
        intensity={7 * stationFade}
        distance={12}
        decay={2}
        color="#22d3ee"
      />
    </group>
  );
}
