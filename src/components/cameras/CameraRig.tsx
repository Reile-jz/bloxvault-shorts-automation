import React from 'react';
import { useThree } from '@react-three/fiber';
import { interpolate } from 'remotion';

interface CameraRigProps {
  frame: number;
  shot1Progress: number;
  shot2Progress: number;
  shot3Progress: number;
  shot4Progress: number;
  shot5Progress: number;
  overallProgress: number;
}

export function CameraRig({
  frame,
  shot1Progress,
  shot2Progress,
  shot3Progress,
  shot4Progress,
  shot5Progress
}: CameraRigProps) {
  const { camera } = useThree();

  // Active shot index derived purely from the current frame
  const shotIndex = frame < 120 ? 0
    : frame < 240 ? 1
    : frame < 360 ? 2
    : frame < 435 ? 3
    : frame < 510 ? 4
    : 5;

  // Deterministic per-shot poses (pure functions of frame-driven progress).
  // No lerp, no refs, no state: the camera pose for frame N depends only on N,
  // so renders are reproducible under any concurrency setting.
  const clamp = { extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const };
  let camX = 0;
  let camY = 0;
  let camZ = 0;
  let tgtX = 0;
  let tgtY = 0;
  let tgtZ = 0;

  if (shotIndex === 0) {
    // SHOT 1: Waking up (frames 0-119) - wide establishing shot
    camX = interpolate(shot1Progress, [0, 1], [-6, -4], clamp);
    camY = interpolate(shot1Progress, [0, 1], [3.5, 3], clamp);
    camZ = interpolate(shot1Progress, [0, 1], [8, 6], clamp);
    tgtX = interpolate(shot1Progress, [0, 1], [-1.5, -0.5], clamp);
    tgtY = interpolate(shot1Progress, [0, 1], [1.5, 1.3], clamp);
    tgtZ = interpolate(shot1Progress, [0, 1], [-1, 0], clamp);
  } else if (shotIndex === 1) {
    // SHOT 2: Something is wrong (frames 120-239) - push-in
    camX = interpolate(shot2Progress, [0, 1], [-4, -2], clamp);
    camY = interpolate(shot2Progress, [0, 1], [2.5, 2], clamp);
    camZ = interpolate(shot2Progress, [0, 1], [5, 3], clamp);
    tgtX = interpolate(shot2Progress, [0, 1], [-1, -0.5], clamp);
    tgtY = interpolate(shot2Progress, [0, 1], [1.2, 1], clamp);
    tgtZ = interpolate(shot2Progress, [0, 1], [0, -0.5], clamp);
  } else if (shotIndex === 2) {
    // SHOT 3: The discovery (frames 240-359) - at the window
    camX = interpolate(shot3Progress, [0, 1], [-2.5, -1.5], clamp);
    camY = interpolate(shot3Progress, [0, 1], [2.2, 1.8], clamp);
    camZ = interpolate(shot3Progress, [0, 1], [3.5, 2], clamp);
    tgtX = interpolate(shot3Progress, [0, 1], [-0.5, -0.2], clamp);
    tgtY = interpolate(shot3Progress, [0, 1], [1.5, 1.3], clamp);
    tgtZ = interpolate(shot3Progress, [0, 1], [1, 0.5], clamp);
  } else if (shotIndex === 3) {
    // SHOT 4a: The zombie notices him (frames 360-434)
    camX = interpolate(shot4Progress, [0, 0.5], [-1.5, -0.5], clamp);
    camY = interpolate(shot4Progress, [0, 1], [2, 1.5], clamp);
    camZ = interpolate(shot4Progress, [0, 0.5], [2.5, 1.5], clamp);
    tgtX = interpolate(shot4Progress, [0, 0.5], [0, 0], clamp);
    tgtY = interpolate(shot4Progress, [0, 1], [1.2, 1], clamp);
    tgtZ = interpolate(shot4Progress, [0, 0.5], [0, -1], clamp);
  } else if (shotIndex === 4) {
    // SHOT 4b: Closer on primary zombie (frames 435-509)
    camX = interpolate(shot4Progress, [0.5, 1], [-0.5, -1.5], clamp);
    camY = interpolate(shot4Progress, [0.5, 1], [1.5, 1.2], clamp);
    camZ = interpolate(shot4Progress, [0.5, 1], [1.5, 0.5], clamp);
    tgtX = interpolate(shot4Progress, [0.5, 1], [0.5, 0], clamp);
    tgtY = interpolate(shot4Progress, [0.5, 1], [1, 0.8], clamp);
    tgtZ = interpolate(shot4Progress, [0.5, 1], [-0.5, -1], clamp);
  } else {
    // SHOT 5: The threat (frames 510-599)
    camX = interpolate(shot5Progress, [0, 1], [-1, -1.5], clamp);
    camY = interpolate(shot5Progress, [0, 1], [1.8, 1.5], clamp);
    camZ = interpolate(shot5Progress, [0, 1], [1.5, 0.8], clamp);
    tgtX = interpolate(shot5Progress, [0, 1], [0, -0.2], clamp);
    tgtY = interpolate(shot5Progress, [0, 1], [1.3, 1.1], clamp);
    tgtZ = interpolate(shot5Progress, [0, 1], [0.2, 0], clamp);
  }

  // Frame-exact, stateless camera application. Values are a pure function of
  // the frame, so this is idempotent and synchronous on the first render pass.
  camera.position.set(camX, camY, camZ);
  camera.lookAt(tgtX, tgtY, tgtZ);

  return null;
}
