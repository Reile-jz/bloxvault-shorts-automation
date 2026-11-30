import React, { useMemo } from 'react';
import * as THREE from 'three';
import { interpolate } from 'remotion';
import {
  CLAMP,
  LEAP_END,
  LEAP_START,
  SPRINT_START,
  VAULT_END,
  VAULT_START,
  getAvatarPose,
} from './timeline';
import { createFaceTexture, createHoodieTexture } from './textures';

// Multi-part blocky protagonist, grounded at y = 0 (the root group's y is the
// bottom of the sneakers). Every transform derives from the frame through
// getAvatarPose + local deterministic cycles. No refs, no effects, no useFrame.

const HIP_Y = 1.13;
const SHOULDER_Y = 2.03;

interface ProtagonistAvatarProps {
  frame: number;
}

export function ProtagonistAvatar({ frame }: ProtagonistAvatarProps) {
  // --- Geometry (created once) ---
  const parts = useMemo(() => {
    const upperLeg = new THREE.BoxGeometry(0.3, 0.5, 0.34);
    const lowerLeg = new THREE.BoxGeometry(0.26, 0.45, 0.3);
    const sneaker = new THREE.BoxGeometry(0.32, 0.18, 0.52);
    const sole = new THREE.BoxGeometry(0.34, 0.06, 0.56);
    const torso = new THREE.BoxGeometry(0.85, 1.0, 0.5);
    const collar = new THREE.BoxGeometry(0.62, 0.2, 0.54);
    const undershirt = new THREE.BoxGeometry(0.3, 0.34, 0.53);
    const upperArm = new THREE.BoxGeometry(0.26, 0.45, 0.28);
    const lowerArm = new THREE.BoxGeometry(0.22, 0.42, 0.24);
    const hand = new THREE.BoxGeometry(0.18, 0.16, 0.18);
    const head = new THREE.BoxGeometry(0.62, 0.55, 0.6);
    const face = new THREE.PlaneGeometry(0.5, 0.5);
    const hairTop = new THREE.BoxGeometry(0.68, 0.16, 0.66);
    const hairBack = new THREE.BoxGeometry(0.64, 0.44, 0.2);
    const hairSide = new THREE.BoxGeometry(0.08, 0.32, 0.52);
    const hairFringe = new THREE.BoxGeometry(0.62, 0.12, 0.16);
    const backpack = new THREE.BoxGeometry(0.52, 0.72, 0.26);
    const backpackFlap = new THREE.BoxGeometry(0.52, 0.2, 0.3);
    const backpackStrap = new THREE.BoxGeometry(0.09, 0.6, 0.05);
    return {
      upperLeg, lowerLeg, sneaker, sole, torso, collar, undershirt,
      upperArm, lowerArm, hand, head, face, hairTop, hairBack, hairSide,
      hairFringe, backpack, backpackFlap, backpackStrap,
      torsoEdge: new THREE.EdgesGeometry(torso, 12),
      headEdge: new THREE.EdgesGeometry(head, 12),
    };
  }, []);

  // --- Materials (created once) ---
  const mats = useMemo(() => {
    return {
      skin: new THREE.MeshStandardMaterial({ color: '#f0c48a', roughness: 0.55, metalness: 0.02 }),
      hoodiePlain: new THREE.MeshStandardMaterial({ color: '#2e3a52', roughness: 0.85, metalness: 0.04 }),
      pants: new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.8, metalness: 0.05 }),
      sneaker: new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.5, metalness: 0.05 }),
      sole: new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.9, metalness: 0 }),
      undershirt: new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.7, metalness: 0 }),
      hair: new THREE.MeshStandardMaterial({ color: '#17120e', roughness: 0.65, metalness: 0.05 }),
      backpack: new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.7, metalness: 0.1 }),
      backpackAccent: new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.5, metalness: 0.2 }),
      edge: new THREE.LineBasicMaterial({ color: '#0b0e18' }),
    };
  }, []);

  // --- Canvas textures (created once) ---
  const tex = useMemo(() => {
    return {
      face: createFaceTexture(),
      hoodie: createHoodieTexture(),
    };
  }, []);

  // --- Deterministic pose ---
  const pose = getAvatarPose(frame);

  // Nervous breathing / weight shift while idle (frames < sprint).
  const idle = frame < SPRINT_START - 5;
  const breathe = idle ? Math.sin(frame * 0.09) * 0.02 : 0;
  const sway = idle ? Math.sin(frame * 0.03) * 0.025 : 0;

  // Head glance windows (frames 60-90 quick look away, 180-240 stare at the
  // window where the eyes appear at 195).
  const glanceAway = interpolate(frame, [58, 70, 84, 96], [0, -0.45, -0.45, 0], CLAMP);
  const glanceWindow = interpolate(frame, [178, 192, 222, 238], [0, 0.85, 0.85, 0], CLAMP);

  // Flinch pulses at the three knocks.
  let flinch = 0;
  for (const k of [260, 285, 310]) flinch += Math.exp(-((frame - k) ** 2) / 9);

  // Run cycle: continuous phase so the gait stays coherent across windows.
  const runAmp = interpolate(frame, [SPRINT_START, SPRINT_START + 12], [0, 1], CLAMP);
  const runPhase = frame * 0.5;
  const running = frame >= SPRINT_START && frame < LEAP_START;
  const hipSwing = Math.sin(runPhase) * 0.9 * runAmp;
  const kneeL = Math.max(0, Math.sin(runPhase - 0.9)) * 1.25 * runAmp;
  const kneeR = Math.max(0, Math.sin(runPhase + Math.PI - 0.9)) * 1.25 * runAmp;
  const armSwing = -Math.sin(runPhase) * 0.95 * runAmp;
  const bob = running ? Math.abs(Math.sin(runPhase)) * 0.06 : breathe;

  // Vault tuck over the suitcase (frames 438-462).
  const vaultT = interpolate(frame, [VAULT_START, VAULT_END], [0, 1], CLAMP);
  const tuck = frame >= VAULT_START && frame < VAULT_END ? Math.sin(Math.PI * vaultT) : 0;

  // Hands-on-knees brake after the vault (frames 485-505).
  const brake = interpolate(frame, [485, 494, 498, 505], [0, 1, 1, 0], CLAMP);

  // Leap through the doors (frames 505-525).
  const leap = interpolate(frame, [LEAP_START, LEAP_START + 6, LEAP_END - 4, LEAP_END], [0, 1, 1, 0.2], CLAMP);

  // Startled snap toward the clock at frame 630.
  const startle = Math.exp(-((frame - 630) ** 2) / 30);

  // Compose local rotations.
  const hipL = hipSwing - tuck * 1.3 - brake * 0.35 + leap * 0.5;
  const hipR = -hipSwing - tuck * 1.3 - brake * 0.35 - leap * 0.25;
  const kneeRotL = kneeL + tuck * 1.9 + brake * 0.5 + leap * 0.35;
  const kneeRotR = kneeR + tuck * 1.9 + brake * 0.5 + leap * 0.35;

  const shoulderL =
    armSwing - tuck * 2.2 - brake * 1.05 + leap * 1.4 - flinch * 0.35 - startle * 0.5;
  const shoulderR =
    -armSwing - tuck * 2.2 - brake * 1.05 + leap * 1.4 - flinch * 0.35 - startle * 0.5;
  const elbow = 0.25 + runAmp * 1.25 + tuck * 0.9 + brake * 1.15 + flinch * 0.5 + startle * 0.3;

  const torsoRotX = 0.16 * runAmp + tuck * 0.35 + brake * 0.78 - leap * 0.12 - flinch * 0.1;
  const headRotX = -flinch * 0.28 - brake * 0.55 - startle * 0.35 + (running ? 0.12 : 0) + Math.sin(frame * 0.05) * (idle ? 0.03 : 0);
  const headRotY = glanceAway + glanceWindow + (idle ? Math.sin(frame * 0.037) * 0.06 : 0);

  const rootY = pose.y + bob;

  // Arm spread during the leap.
  const armSpreadZ = leap * 1.15 + startle * 0.35;

  return (
    <group position={[pose.x, rootY, pose.z]} rotation={[0, pose.rotY, sway]}>
      {/* LEFT LEG (hip pivot) */}
      <group position={[-0.19, HIP_Y, 0]} rotation={[hipL, 0, 0.04]}>
        <mesh geometry={parts.upperLeg} material={mats.pants} position={[0, -0.25, 0]} />
        <group position={[0, -0.5, 0]} rotation={[kneeRotL, 0, 0]}>
          <mesh geometry={parts.lowerLeg} material={mats.pants} position={[0, -0.225, 0]} />
          <group position={[0, -0.45, 0.05]}>
            <mesh geometry={parts.sneaker} material={mats.sneaker} position={[0, -0.09, 0.05]} />
            <mesh geometry={parts.sole} material={mats.sole} position={[0, -0.2, 0.05]} />
          </group>
        </group>
      </group>
      {/* RIGHT LEG */}
      <group position={[0.19, HIP_Y, 0]} rotation={[hipR, 0, -0.04]}>
        <mesh geometry={parts.upperLeg} material={mats.pants} position={[0, -0.25, 0]} />
        <group position={[0, -0.5, 0]} rotation={[kneeRotR, 0, 0]}>
          <mesh geometry={parts.lowerLeg} material={mats.pants} position={[0, -0.225, 0]} />
          <group position={[0, -0.45, 0.05]}>
            <mesh geometry={parts.sneaker} material={mats.sneaker} position={[0, -0.09, 0.05]} />
            <mesh geometry={parts.sole} material={mats.sole} position={[0, -0.2, 0.05]} />
          </group>
        </group>
      </group>

      {/* TORSO — hoodie texture on the front face (material-4 = +z) */}
      <group position={[0, 1.63, 0]} rotation={[torsoRotX, 0, 0]}>
        <mesh geometry={parts.torso}>
          <meshStandardMaterial attach="material-0" color="#2e3a52" roughness={0.85} metalness={0.04} />
          <meshStandardMaterial attach="material-1" color="#2e3a52" roughness={0.85} metalness={0.04} />
          <meshStandardMaterial attach="material-2" color="#2e3a52" roughness={0.85} metalness={0.04} />
          <meshStandardMaterial attach="material-3" color="#2e3a52" roughness={0.85} metalness={0.04} />
          <meshStandardMaterial attach="material-4" map={tex.hoodie} roughness={0.85} metalness={0.04} />
          <meshStandardMaterial attach="material-5" color="#2e3a52" roughness={0.85} metalness={0.04} />
          <lineSegments geometry={parts.torsoEdge} material={mats.edge} />
        </mesh>
        {/* White undershirt + raised collar */}
        <mesh geometry={parts.undershirt} material={mats.undershirt} position={[0, 0.34, 0.02]} />
        <mesh geometry={parts.collar} material={mats.hoodiePlain} position={[0, 0.52, -0.02]} />

        {/* Backpack */}
        <group position={[0, 0.05, -0.4]}>
          <mesh geometry={parts.backpack} material={mats.backpack} />
          <mesh geometry={parts.backpackFlap} material={mats.backpack} position={[0, 0.28, 0.02]} />
          <mesh geometry={parts.backpackStrap} material={mats.backpackAccent} position={[0, 0.18, -0.14]} />
        </group>
        {/* Backpack straps over the shoulders */}
        <mesh geometry={parts.backpackStrap} material={mats.backpack} position={[-0.22, 0.3, 0.27]} rotation={[0.06, 0, 0]} />
        <mesh geometry={parts.backpackStrap} material={mats.backpack} position={[0.22, 0.3, 0.27]} rotation={[0.06, 0, 0]} />

        {/* LEFT ARM (shoulder pivot) */}
        <group position={[-0.56, 0.4, 0]} rotation={[shoulderL, 0, -0.08 - armSpreadZ]}>
          <mesh geometry={parts.upperArm} material={mats.hoodiePlain} position={[0, -0.225, 0]} />
          <group position={[0, -0.45, 0]} rotation={[elbow, 0, 0]}>
            <mesh geometry={parts.lowerArm} material={mats.hoodiePlain} position={[0, -0.21, 0]} />
            <mesh geometry={parts.hand} material={mats.skin} position={[0, -0.48, 0]} />
          </group>
        </group>
        {/* RIGHT ARM */}
        <group position={[0.56, 0.4, 0]} rotation={[shoulderR, 0, 0.08 + armSpreadZ]}>
          <mesh geometry={parts.upperArm} material={mats.hoodiePlain} position={[0, -0.225, 0]} />
          <group position={[0, -0.45, 0]} rotation={[elbow, 0, 0]}>
            <mesh geometry={parts.lowerArm} material={mats.hoodiePlain} position={[0, -0.21, 0]} />
            <mesh geometry={parts.hand} material={mats.skin} position={[0, -0.48, 0]} />
          </group>
        </group>

        {/* HEAD + face + layered hair */}
        <group position={[0, 0.82, 0]} rotation={[headRotX, headRotY, 0]}>
          <mesh geometry={parts.head} material={mats.skin}>
            <lineSegments geometry={parts.headEdge} material={mats.edge} />
          </mesh>
          <mesh geometry={parts.face} position={[0, 0.01, 0.302]}>
            <meshBasicMaterial map={tex.face} transparent toneMapped={false} />
          </mesh>
          <mesh geometry={parts.hairTop} material={mats.hair} position={[0, 0.33, -0.02]} />
          <mesh geometry={parts.hairBack} material={mats.hair} position={[0, 0.08, -0.26]} />
          <mesh geometry={parts.hairSide} material={mats.hair} position={[-0.33, 0.12, -0.02]} />
          <mesh geometry={parts.hairSide} material={mats.hair} position={[0.33, 0.12, -0.02]} />
          <mesh geometry={parts.hairFringe} material={mats.hair} position={[0, 0.27, 0.26]} />
        </group>
      </group>
    </group>
  );
}
