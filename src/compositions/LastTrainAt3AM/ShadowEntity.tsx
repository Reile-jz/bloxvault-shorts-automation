import React, { useMemo } from 'react';
import * as THREE from 'three';
import { interpolate } from 'remotion';
import { CLAMP, EYES_APPEAR_FRAME, getAvatarPose, getEntityPose, getEntityVisible } from './timeline';

// Tall multi-limbed shadow silhouette. Deterministic: path from
// getEntityPose, jab pulses from gaussian bumps, smoke trail re-evaluates the
// same path function at past frames. No refs, no effects, no useFrame.

const JAB_FRAMES = [260, 285, 310];
const POUND_FRAMES = [562, 594, 626];

interface ShadowEntityProps {
  frame: number;
}

export function ShadowEntity({ frame }: ShadowEntityProps) {
  // --- Geometry (created once) ---
  const parts = useMemo(() => {
    const leg = new THREE.BoxGeometry(0.24, 1.3, 0.3);
    const torso = new THREE.BoxGeometry(0.95, 1.05, 0.4);
    const shoulder = new THREE.BoxGeometry(1.3, 0.22, 0.44);
    const armUpper = new THREE.BoxGeometry(0.16, 0.8, 0.2);
    const armLower = new THREE.BoxGeometry(0.12, 0.85, 0.16);
    const claw = new THREE.BoxGeometry(0.14, 0.3, 0.18);
    const head = new THREE.BoxGeometry(0.42, 0.5, 0.38);
    const spike = new THREE.BoxGeometry(0.1, 0.4, 0.12);
    const eye = new THREE.PlaneGeometry(0.12, 0.16);
    return { leg, torso, shoulder, armUpper, armLower, claw, head, spike, eye };
  }, []);

  // --- Materials (created once; opacity driven declaratively) ---
  const mats = useMemo(() => {
    return {
      body: new THREE.MeshStandardMaterial({
        color: '#05050a',
        emissive: new THREE.Color('#0b0e1e'),
        emissiveIntensity: 1,
        roughness: 0.4,
        metalness: 0.1,
        transparent: true,
        opacity: 0,
      }),
      eye: new THREE.MeshBasicMaterial({
        color: '#ff1e27',
        toneMapped: false,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
      }),
    };
  }, []);

  // --- Smoke trail instanced mesh (created once) ---
  const inst = useMemo(() => {
    const dummy = new THREE.Object3D();
    const smokeGeo = new THREE.BoxGeometry(1, 1, 1);
    const smokeMat = new THREE.MeshStandardMaterial({
      color: '#07070f',
      emissive: new THREE.Color('#0a0d1c'),
      roughness: 0.9,
      metalness: 0,
      transparent: true,
      opacity: 0.8,
    });
    const smoke = new THREE.InstancedMesh(smokeGeo, smokeMat, 18);
    smoke.frustumCulled = false;
    return { dummy, smoke };
  }, []);

  const pose = getEntityPose(frame);
  const visible = getEntityVisible(frame);

  // Fade the silhouette in just before the eyes ignite at frame 195.
  const bodyOpacity =
    interpolate(frame, [EYES_APPEAR_FRAME - 24, EYES_APPEAR_FRAME - 4], [0, 0.94], CLAMP) *
    interpolate(frame, [540, 565], [1, 0.6], CLAMP);
  const eyeOpacity = interpolate(frame, [EYES_APPEAR_FRAME, EYES_APPEAR_FRAME + 18], [0, 1], CLAMP);
  mats.body.opacity = bodyOpacity;
  mats.eye.opacity = eyeOpacity;

  // Jab pulses (window knocks) and pounding pulses (sealed behind doors).
  let jab = 0;
  for (const k of JAB_FRAMES) jab += Math.exp(-((frame - k) ** 2) / 12);
  for (const k of POUND_FRAMES) jab += 0.8 * Math.exp(-((frame - k) ** 2) / 14);

  // Face the protagonist (or the door while pounding).
  const target = getAvatarPose(frame);
  const rotY = Math.atan2(target.x - pose.x, target.z - pose.z);

  // Eye flare on jabs.
  const eyeScale = 1 + 0.9 * Math.min(jab, 1.2);

  // --- Smoke trail: re-evaluate the deterministic path at past frames ---
  const dummy = inst.dummy;
  for (let i = 0; i < 18; i++) {
    const t = frame - i * 5;
    if (t < EYES_APPEAR_FRAME - 24) {
      dummy.position.set(0, -50, 0); // park unused cubes far below
      dummy.scale.set(0.001, 0.001, 0.001);
      dummy.updateMatrix();
      inst.smoke.setMatrixAt(i, dummy.matrix);
      continue;
    }
    const p = getEntityPose(t);
    const age = i / 18;
    const s = 0.55 * (1 - age * 0.7);
    dummy.position.set(
      p.x + Math.sin(t * 0.31 + i * 2.1) * 0.12,
      0.7 + i * 0.14 + Math.cos(t * 0.23 + i) * 0.08,
      p.z - 0.3 - i * 0.22,
    );
    dummy.scale.set(s, s, s);
    dummy.rotation.set(t * 0.05 + i, i * 0.7, 0);
    dummy.updateMatrix();
    inst.smoke.setMatrixAt(i, dummy.matrix);
  }
  dummy.scale.set(1, 1, 1);
  dummy.rotation.set(0, 0, 0);
  inst.smoke.instanceMatrix.needsUpdate = true;

  if (!visible) return null;

  return (
    <group>
      <primitive object={inst.smoke} />
      <group position={[pose.x, pose.y, pose.z]} rotation={[0, rotY, 0]}>
        {/* Legs */}
        <mesh geometry={parts.leg} material={mats.body} position={[-0.2, 0.65, 0]} rotation={[0, 0, 0.06]} />
        <mesh geometry={parts.leg} material={mats.body} position={[0.2, 0.65, 0]} rotation={[0, 0, -0.06]} />
        {/* Torso + shoulders + spikes */}
        <mesh geometry={parts.torso} material={mats.body} position={[0, 1.8, 0]} />
        <mesh geometry={parts.shoulder} material={mats.body} position={[0, 2.35, 0]} />
        <mesh geometry={parts.spike} material={mats.body} position={[-0.5, 2.6, 0]} rotation={[0, 0, -0.35]} />
        <mesh geometry={parts.spike} material={mats.body} position={[0.5, 2.6, 0]} rotation={[0, 0, 0.35]} />
        <mesh geometry={parts.spike} material={mats.body} position={[0, 2.75, 0]} rotation={[0, 0, 0.1]} />

        {/* Primary arms (left hangs, right jabs toward the glass) */}
        <group position={[-0.68, 2.3, 0]} rotation={[-0.15, 0, -0.12]}>
          <mesh geometry={parts.armUpper} material={mats.body} position={[0, -0.4, 0]} />
          <group position={[0, -0.8, 0]} rotation={[0.4, 0, 0]}>
            <mesh geometry={parts.armLower} material={mats.body} position={[0, -0.42, 0]} />
            <mesh geometry={parts.claw} material={mats.body} position={[0, -0.95, 0]} />
          </group>
        </group>
        <group position={[0.68, 2.3, 0]} rotation={[-jab * 1.9, 0, 0.12]}>
          <mesh geometry={parts.armUpper} material={mats.body} position={[0, -0.4, 0]} />
          <group position={[0, -0.8, 0]} rotation={[-0.3 - jab * 0.6, 0, 0]}>
            <mesh geometry={parts.armLower} material={mats.body} position={[0, -0.42, 0]} />
            <mesh geometry={parts.claw} material={mats.body} position={[0, -0.95, 0]} />
          </group>
        </group>
        {/* Extra rear limbs (eerie multi-limbed silhouette) */}
        <group position={[-0.4, 2.28, -0.24]} rotation={[0.5, 0, -0.5]}>
          <mesh geometry={parts.armLower} material={mats.body} position={[0, -0.45, 0]} />
        </group>
        <group position={[0.4, 2.28, -0.24]} rotation={[0.5, 0, 0.5]}>
          <mesh geometry={parts.armLower} material={mats.body} position={[0, -0.45, 0]} />
        </group>

        {/* Head with glowing eyes (facing the protagonist) */}
        <group position={[0, 2.85, 0]}>
          <mesh geometry={parts.head} material={mats.body} />
          <mesh geometry={parts.eye} material={mats.eye} position={[-0.1, 0.05, 0.2]} scale={[eyeScale, eyeScale, 1]} />
          <mesh geometry={parts.eye} material={mats.eye} position={[0.1, 0.05, 0.2]} scale={[eyeScale, eyeScale, 1]} />
        </group>
      </group>
    </group>
  );
}
