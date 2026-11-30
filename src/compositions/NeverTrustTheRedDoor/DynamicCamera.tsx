import React from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { Easing, interpolate } from 'remotion';
import {
  CLAMP,
  FREEZE_FRAME,
  JUMP_END,
  JUMP_START,
  SPRINT_START,
  TENSION_START,
  getAvatarZ,
} from './timeline';

// Stateless, deterministic camera. The pose for frame N depends only on N —
// set + lookAt every render, no lerp state, no refs, no effects — so renders
// are reproducible at any concurrency. Cut points align with the story beats.
// All poses are checked against the world so the camera never clips through
// walls (|x| < 3.35 inside the corridor), the floor (y >= 0.7), or the portal.

interface DynamicCameraProps {
  frame: number;
}

export function DynamicCamera({ frame }: DynamicCameraProps) {
  const { camera } = useThree();
  const az = getAvatarZ(frame);

  let px = 0;
  let py = 2.1;
  let pz = 15.5;
  let tx = 0;
  let ty = 2.8;
  let tz = 0;
  let fov = 46;

  if (frame < SPRINT_START) {
    // Beat 1: dramatic push-in toward the Red Door.
    const p = frame / SPRINT_START;
    px = 0;
    py = 2.1;
    pz = 15.5 - 7 * p; // 15.5 -> 8.5
    tx = 0;
    ty = 2.8;
    tz = 0; // look at the door
  } else if (frame < TENSION_START) {
    // Beat 2: 3/4 action tracking shot, slightly ahead and to the side,
    // framing the sprinting avatar AND the collapsing tiles behind it.
    px = 2.7;
    py = 3.1;
    pz = az + 4.6;
    tx = 0.35;
    ty = 1.35;
    tz = az - 2.6;
  } else if (frame < JUMP_START) {
    // Beat 3a: low-angle dramatic reveal of the Shadow Entity looming behind.
    px = 2.2;
    py = 0.8;
    pz = az + 0.6;
    tx = -0.6;
    ty = 2.9;
    tz = az - 4.2;
  } else if (frame < JUMP_END) {
    // Beat 3b: sweeping arc following the jump across the gap.
    const p = (frame - JUMP_START) / (JUMP_END - JUMP_START);
    const ang = 2.35 - 1.6 * p;
    px = Math.sin(ang) * 7.8;
    py = 3.2 + 2.6 * Math.sin(Math.PI * p);
    pz = 18.8 + Math.cos(ang) * 7.8;
    tx = 0;
    ty = 1.7 + 2.2 * Math.sin(Math.PI * p);
    tz = 17.2 + 3.2 * p; // the airborne avatar
  } else {
    // Beat 4: reverse-angle dolly behind the portal arch into the freeze-frame.
    const p = interpolate(frame, [JUMP_END, FREEZE_FRAME - 4], [0, 1], {
      ...CLAMP,
      easing: Easing.inOut(Easing.cubic),
    });
    px = 0;
    py = 2.35;
    pz = 28.8 - 1.1 * p;
    tx = 0;
    ty = 2.2;
    tz = 24.0; // the frozen avatar
    fov = 46 - 6 * p;
    // Slow menacing creep after the punch settles.
    const creep = interpolate(frame, [FREEZE_FRAME + 6, 598], [0, 1], CLAMP);
    pz -= creep * 0.55;
    fov -= creep * 2;
    // Subtle handheld sway while frozen.
    px += Math.sin(frame * 0.11) * 0.06;
    py += Math.sin(frame * 0.09) * 0.045;
  }

  // Deterministic impact shakes: door slam (frame 30), freeze punch (frame 510).
  const slamShake = 0.22 * Math.exp(-((frame - 31) ** 2) / 14);
  const punchShake = 0.12 * Math.exp(-((frame - 511) ** 2) / 6);
  const shake = slamShake + punchShake;
  px += Math.sin(frame * 9.1) * shake;
  py += Math.cos(frame * 7.7) * shake * 0.6;

  // FOV punch at the freeze-frame (idempotent per frame).
  fov -= 6 * Math.exp(-((frame - 510.5) ** 2) / 5);

  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(px, py, pz);
  cam.lookAt(tx, ty, tz);
  cam.fov = fov;
  cam.updateProjectionMatrix();

  return null;
}
