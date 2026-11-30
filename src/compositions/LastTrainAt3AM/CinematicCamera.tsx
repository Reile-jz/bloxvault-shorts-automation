import React from 'react';
import { useThree } from '@react-three/fiber';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import {
  CLAMP,
  DOORS_SLAM_FRAME,
  KNOCK_FRAMES,
  LED_FLIP_FRAME,
  SHOT1_END,
  SHOT2_END,
  SHOT3_END,
  SHOT4_END,
  SHOT5_END,
  SHOT6_END,
  getAvatarPose,
} from './timeline';

// Stateless, deterministic cinematic camera. The pose for frame N depends only
// on N: position.set + lookAt + rotateZ every render, no lerp state, no refs,
// no effects — reproducible at any render concurrency. Seven sharp cuts aligned
// with the storyboard beats. Inside-car shots are bounded to |x| <= 1.45 and
// 0.8 <= y <= 1.9 so the camera can never clip through the walls or floor.

function hash(n: number): number {
  const s = Math.sin(n) * 43758.5453123;
  return s - Math.floor(s);
}

// Hand-held micro shake (deterministic).
function shake(seed: number, f: number, amp: number): [number, number] {
  return [
    (hash(f * 12.9898 + seed * 78.233) - 0.5) * 2 * amp,
    (hash(f * 45.1645 + seed * 12.9898) - 0.5) * 2 * amp,
  ];
}

export function CinematicCamera() {
  const frame = useCurrentFrame();
  const { camera } = useThree();

  let px = 1.2;
  let py = 1.9;
  let pz = -1.2;
  let tx = 0.1;
  let ty = 1.6;
  let tz = -4;
  let roll = 0.1;
  let shakeAmp = 0.004;

  if (frame < SHOT1_END) {
    // SHOT 1 (0-75) Hook: Dutch-angle medium close-up, slow push back.
    const p = frame / SHOT1_END;
    px = interpolate(p, [0, 1], [1.2, 1.0]);
    py = interpolate(p, [0, 1], [1.9, 1.78]);
    pz = interpolate(p, [0, 1], [-1.2, -1.7]);
    tx = 0.1;
    ty = 1.6;
    tz = -4;
    roll = interpolate(p, [0, 1], [0.12, 0.07]);
    // Micro impact shake when the LED flips at frame 15.
    const impact = Math.exp(-((frame - LED_FLIP_FRAME) ** 2) / 10);
    shakeAmp = 0.004 + impact * 0.05;
  } else if (frame < SHOT2_END) {
    // SHOT 2 (75-155) Rule 1: low-angle over-the-shoulder down the aisle.
    const p = (frame - SHOT1_END) / (SHOT2_END - SHOT1_END);
    px = interpolate(p, [0, 1], [0.55, 0.5]);
    py = interpolate(p, [0, 1], [0.85, 0.8]);
    pz = interpolate(p, [0, 1], [-0.6, -1.0]);
    tx = 0;
    ty = 1.3;
    tz = -13.5;
    roll = 0.03;
    shakeAmp = 0.006; // sway with the train
  } else if (frame < SHOT3_END) {
    // SHOT 3 (155-255) Rule 2: tight side close-up on the face.
    const p = (frame - SHOT2_END) / (SHOT3_END - SHOT2_END);
    px = interpolate(p, [0, 1], [1.35, 1.45]);
    py = interpolate(p, [0, 1], [1.62, 1.6]);
    pz = interpolate(p, [0, 1], [-2.9, -3.3]);
    tx = 0.1;
    ty = 2.4;
    tz = -4;
    roll = 0.02;
    shakeAmp = 0.003;
  } else if (frame < SHOT4_END) {
    // SHOT 4 (255-345) The Knocks: snap toward the window on each knock,
    // then a fast whip-pan to the rear door as the entity breaches.
    let push = 0;
    for (const k of KNOCK_FRAMES) push += 0.55 * Math.exp(-((frame - k) ** 2) / 16);
    const knockShake = KNOCK_FRAMES.reduce(
      (acc, k) => acc + Math.exp(-((frame - k) ** 2) / 8),
      0,
    );
    // Whip-pan 325-336 to the rear door.
    const whip = interpolate(frame, [325, 336], [0, 1], {
      ...CLAMP,
      easing: Easing.in(Easing.quad),
    });
    const baseX = 0.85;
    const baseY = 1.55;
    const baseZ = -2.6;
    const lookX = -2.2;
    const lookY = 1.5;
    const lookZ = -5.6;
    // Push toward the window along the view axis.
    const dx = lookX - baseX;
    const dz = lookZ - baseZ;
    const len = Math.sqrt(dx * dx + dz * dz);
    px = baseX + (dx / len) * push;
    py = baseY + push * 0.06;
    pz = baseZ + (dz / len) * push;
    tx = lookX;
    ty = lookY;
    tz = lookZ;
    roll = 0.05;
    // Blend into the whip-pan end pose.
    px = interpolate(whip, [0, 1], [px, 0.5]);
    py = interpolate(whip, [0, 1], [py, 1.45]);
    pz = interpolate(whip, [0, 1], [pz, -8.0]);
    tx = interpolate(whip, [0, 1], [tx, 0]);
    ty = interpolate(whip, [0, 1], [ty, 1.3]);
    tz = interpolate(whip, [0, 1], [tz, -13.5]);
    roll = interpolate(whip, [0, 1], [roll, 0.02]);
    shakeAmp = 0.004 + knockShake * 0.035;
  } else if (frame < SHOT5_END) {
    // SHOT 5 (345-470) The Chase: high-energy tracking, slightly ahead of the
    // sprinting protagonist, following the vault arc.
    const az = getAvatarPose(frame);
    px = 1.32;
    py = 1.72;
    pz = az.z + 3.1;
    tx = 0;
    ty = 1.25 + az.y * 0.55;
    tz = az.z - 2.2;
    roll = 0.04;
    shakeAmp = 0.012; // sprint energy
  } else if (frame < SHOT6_END) {
    // SHOT 6 (470-550) The Escape: wide platform angle as the doors burst open
    // and the protagonist leaps out; hold on the slam at 540.
    const p = (frame - SHOT5_END) / (SHOT6_END - SHOT5_END);
    px = interpolate(p, [0, 1], [5.9, 6.3]);
    py = interpolate(p, [0, 1], [2.05, 1.95]);
    pz = interpolate(p, [0, 1], [5.6, 7.0]);
    tx = interpolate(p, [0, 1], [1.2, 3.4]);
    ty = 1.15;
    tz = interpolate(p, [0, 1], [9.2, 9.6]);
    roll = 0.015;
    const slamShake = Math.exp(-((frame - DOORS_SLAM_FRAME) ** 2) / 12);
    shakeAmp = 0.005 + slamShake * 0.045;
  } else {
    // SHOT 7 (550-660) Loop Twist: slow-motion push-in as the protagonist
    // turns toward the station clock (02:59 -> 03:00 at frame 630).
    const p = (frame - SHOT6_END) / (660 - SHOT6_END);
    px = interpolate(p, [0, 1], [5.7, 4.85]);
    py = interpolate(p, [0, 1], [1.78, 1.62]);
    pz = interpolate(p, [0, 1], [12.7, 11.2]);
    // Drift the look target up toward the clock pylon so the flip reads.
    tx = interpolate(p, [0, 1], [4.5, 5.9]);
    ty = interpolate(p, [0, 1], [1.5, 1.75]);
    tz = interpolate(p, [0, 1], [9.35, 9.0]);
    roll = 0.01;
    const flipShake = Math.exp(-((frame - 630) ** 2) / 10);
    shakeAmp = 0.002 + flipShake * 0.03;
  }
  // Bound inside-car shots (cuts 1-5) so the camera never clips geometry.
  if (frame < SHOT5_END) {
    px = Math.max(-1.45, Math.min(1.45, px));
    py = Math.max(0.8, Math.min(1.9, py));
  }

  // Deterministic hand-held shake.
  const [sx, sy] = shake(1.7, frame, shakeAmp);

  camera.position.set(px + sx, py + sy, pz);
  camera.lookAt(tx, ty, tz);
  camera.rotateZ(roll + sy * 0.4);

  return null;
}
