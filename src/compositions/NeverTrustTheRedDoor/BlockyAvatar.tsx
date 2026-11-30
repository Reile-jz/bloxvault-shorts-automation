import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Easing, interpolate } from 'remotion';
import {
  CLAMP,
  FREEZE_FRAME,
  JUMP_END,
  JUMP_START,
  SPRINT_START,
  getAvatarFacing,
  getAvatarY,
  getAvatarZ,
} from './timeline';

// Classic blocky Roblox-style avatar. The root group pivots at y = 0, which is
// the EXACT bottom of the feet, so the avatar can never sink into the floor
// tiles (getAvatarY is >= 0 at all times). Every transform is a declarative
// prop computed from the frame: no refs, no effects, no useFrame.

interface BlockyAvatarProps {
  frame: number;
}

export function BlockyAvatar({ frame }: BlockyAvatarProps) {
  // --- Memoized geometry, edges and materials (created once per mount) ---
  const parts = useMemo(() => {
    const leg = new THREE.BoxGeometry(0.38, 1.1, 0.42);
    const torso = new THREE.BoxGeometry(0.85, 1.05, 0.48);
    const arm = new THREE.BoxGeometry(0.3, 1.05, 0.36);
    const head = new THREE.BoxGeometry(0.62, 0.55, 0.6);
    const face = new THREE.PlaneGeometry(0.5, 0.5);
    return {
      leg,
      torso,
      arm,
      head,
      face,
      legEdge: new THREE.EdgesGeometry(leg, 12),
      torsoEdge: new THREE.EdgesGeometry(torso, 12),
      armEdge: new THREE.EdgesGeometry(arm, 12),
      headEdge: new THREE.EdgesGeometry(head, 12),
    };
  }, []);

  const materials = useMemo(() => {
    return {
      leg: new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.5, metalness: 0.05 }),
      torso: new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.45, metalness: 0.08 }),
      arm: new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.5, metalness: 0.05 }),
      head: new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.35, metalness: 0.05 }),
      edge: new THREE.LineBasicMaterial({ color: '#0d0d1a' }),
    };
  }, []);

  // Canvas-generated determined face (eyes + brows + mouth), cached once.
  const faceTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, 256, 256);
      ctx.fillStyle = '#111318';
      // Eyes
      ctx.fillRect(52, 78, 42, 58);
      ctx.fillRect(162, 78, 42, 58);
      // Angled, determined brows
      ctx.beginPath();
      ctx.moveTo(46, 62);
      ctx.lineTo(98, 78);
      ctx.lineTo(98, 92);
      ctx.lineTo(46, 76);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(210, 62);
      ctx.lineTo(158, 78);
      ctx.lineTo(158, 92);
      ctx.lineTo(210, 76);
      ctx.closePath();
      ctx.fill();
      // Determined mouth
      ctx.fillRect(94, 178, 68, 13);
      ctx.fillRect(84, 166, 12, 14);
      ctx.fillRect(160, 166, 12, 14);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  // --- Deterministic pose (pure function of the frame) ---
  const az = getAvatarZ(frame);
  const ay = getAvatarY(frame);
  const facing = getAvatarFacing(frame);

  // Walk -> sprint blend (faster cycle once the floor starts vanishing)
  const runBlend = interpolate(frame, [SPRINT_START - 4, SPRINT_START + 10], [0, 1], CLAMP);
  const cycleSpeed = 0.18 + 0.27 * runBlend;
  const swing = Math.sin(frame * cycleSpeed) * (0.55 + 0.4 * runBlend);

  const airborne = frame >= JUMP_START && frame < JUMP_END;
  const jumpP = interpolate(frame, [JUMP_START, JUMP_END], [0, 1], CLAMP);
  const flip = airborne ? -jumpP * Math.PI * 2 : 0; // full front flip mid-air
  const tuck = airborne ? Math.sin(Math.PI * jumpP) * 1.1 : 0;

  // Freeze-frame heroic pose (arms thrown up, chest open)
  const hero = interpolate(frame, [FREEZE_FRAME, FREEZE_FRAME + 10], [0, 1], {
    ...CLAMP,
    easing: Easing.out(Easing.back(1.5)),
  });

  const swingAmt = airborne ? 0 : swing;
  const legAmp = 0.95 * (1 - hero);
  const armAmp = 0.7 * (1 - hero);

  const leftLegX = -swingAmt * legAmp - 1.2 * tuck;
  const rightLegX = swingAmt * legAmp - 1.2 * tuck;
  const leftArmX = swingAmt * armAmp - 1.1 * tuck;
  const rightArmX = -swingAmt * armAmp - 1.1 * tuck;
  const leftArmZ = -2.35 * hero;
  const rightArmZ = 2.35 * hero;
  const legSpreadZ = 0.15 * hero;

  return (
    <group position={[0, ay, az]} rotation={[0, facing, 0]}>
      {/* Flip/tuck pivot at the avatar's center of mass (~y 1.35) */}
      <group position={[0, 1.35, 0]} rotation={[flip + 0.08 * hero, 0, 0]}>
        <group position={[0, -1.35, 0]}>
          {/* LEFT LEG (hip pivot y = 1.1) */}
          <group position={[-0.22, 1.1, 0]} rotation={[leftLegX, 0, -legSpreadZ]}>
            <mesh geometry={parts.leg} material={materials.leg} position={[0, -0.55, 0]} castShadow>
              <lineSegments geometry={parts.legEdge} material={materials.edge} />
            </mesh>
          </group>
          {/* RIGHT LEG */}
          <group position={[0.22, 1.1, 0]} rotation={[rightLegX, 0, legSpreadZ]}>
            <mesh geometry={parts.leg} material={materials.leg} position={[0, -0.55, 0]} castShadow>
              <lineSegments geometry={parts.legEdge} material={materials.edge} />
            </mesh>
          </group>

          {/* TORSO */}
          <mesh geometry={parts.torso} material={materials.torso} position={[0, 1.625, 0]} castShadow>
            <lineSegments geometry={parts.torsoEdge} material={materials.edge} />
          </mesh>

          {/* LEFT ARM (shoulder pivot y = 2.08) */}
          <group position={[-0.585, 2.08, 0]} rotation={[leftArmX, 0, leftArmZ]}>
            <mesh geometry={parts.arm} material={materials.arm} position={[0, -0.5, 0]} castShadow>
              <lineSegments geometry={parts.armEdge} material={materials.edge} />
            </mesh>
          </group>
          {/* RIGHT ARM */}
          <group position={[0.585, 2.08, 0]} rotation={[rightArmX, 0, rightArmZ]}>
            <mesh geometry={parts.arm} material={materials.arm} position={[0, -0.5, 0]} castShadow>
              <lineSegments geometry={parts.armEdge} material={materials.edge} />
            </mesh>
          </group>

          {/* HEAD + canvas face */}
          <group position={[0, 2.44, 0]}>
            <mesh geometry={parts.head} material={materials.head} castShadow>
              <lineSegments geometry={parts.headEdge} material={materials.edge} />
            </mesh>
            <mesh geometry={parts.face} position={[0, 0.01, 0.302]}>
              <meshBasicMaterial map={faceTexture} transparent toneMapped={false} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}
