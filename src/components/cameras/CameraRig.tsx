import React, { useRef, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { interpolate } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import * as THREE from 'three';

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
  shot5Progress,
  overallProgress
}: CameraRigProps) {
  const { camera } = useThree();
  const targetRef = useRef(new THREE.Vector3());

  // Pre-allocate reusable vectors to avoid GC pressure per frame
  const camPosRef = useRef(new THREE.Vector3());
  const targetRefLocal = useRef(new THREE.Vector3());
  const shotCamPosRefs = useMemo(() => [
    new THREE.Vector3(), // shot1
    new THREE.Vector3(), // shot2
    new THREE.Vector3(), // shot3
    new THREE.Vector3(), // shot4
    new THREE.Vector3(), // shot4b
    new THREE.Vector3(), // shot5
  ], []);
  const shotTargetRefs = useMemo(() => [
    new THREE.Vector3(), // shot1
    new THREE.Vector3(), // shot2
    new THREE.Vector3(), // shot3
    new THREE.Vector3(), // shot4
    new THREE.Vector3(), // shot4b
    new THREE.Vector3(), // shot5
  ], []);

  // SHOT PARAMETERS computed deterministically from frame/progress
  // These replace the useFrame() logic with pure frame-driven calculations

  // SHOT 1: Waking up (0-4s, frames 0-119)
  shotCamPosRefs[0].set(
    interpolate(shot1Progress, [0, 1], [-6, -4], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
    interpolate(shot1Progress, [0, 1], [3.5, 3], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
    interpolate(shot1Progress, [0, 1], [8, 6], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  );
  shotTargetRefs[0].set(
    interpolate(shot1Progress, [0, 1], [-1.5, -0.5], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
    interpolate(shot1Progress, [0, 1], [1.5, 1.3], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
    interpolate(shot1Progress, [0, 1], [-1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  );

  // SHOT 2: Something is wrong (4-8s, frames 120-239)
  shotCamPosRefs[1].set(
    interpolate(shot2Progress, [0, 1], [-4, -2], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
    interpolate(shot2Progress, [0, 1], [2.5, 2], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
    interpolate(shot2Progress, [0, 1], [5, 3], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  );
  shotTargetRefs[1].set(
    interpolate(shot2Progress, [0, 1], [-1, -0.5], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
    interpolate(shot2Progress, [0, 1], [1.2, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
    interpolate(shot2Progress, [0, 1], [0, -0.5], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  );

  // SHOT 3: The discovery (8-12s, frames 240-359)
  shotCamPosRefs[2].set(
    interpolate(shot3Progress, [0, 1], [-2.5, -1.5], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
    interpolate(shot3Progress, [0, 1], [2.2, 1.8], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
    interpolate(shot3Progress, [0, 1], [3.5, 2], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  );
  shotTargetRefs[2].set(
    interpolate(shot3Progress, [0, 1], [-0.5, -0.2], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
    interpolate(shot3Progress, [0, 1], [1.5, 1.3], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
    interpolate(shot3Progress, [0, 1], [1, 0.5], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  );

  // SHOT 4: The zombie notices him (12-17s, frames 360-509)
  shotCamPosRefs[3].set(
    interpolate(shot4Progress, [0, 0.5], [-1.5, -0.5], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
    interpolate(shot4Progress, [0, 1], [2, 1.5], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
    interpolate(shot4Progress, [0, 0.5], [2.5, 1.5], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  );
  shotTargetRefs[3].set(
    interpolate(shot4Progress, [0, 0.5], [0, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
    interpolate(shot4Progress, [0, 1], [1.2, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
    interpolate(shot4Progress, [0, 0.5], [0, -1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  );

  // Shot 4b: Closer on primary zombie
  shotCamPosRefs[4].set(
    interpolate(shot4Progress, [0.5, 1], [-0.5, -1.5], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
    interpolate(shot4Progress, [0.5, 1], [1.5, 1.2], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
    interpolate(shot4Progress, [0.5, 1], [1.5, 0.5], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  );
  shotTargetRefs[4].set(
    interpolate(shot4Progress, [0.5, 1], [0.5, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
    interpolate(shot4Progress, [0.5, 1], [1, 0.8], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
    interpolate(shot4Progress, [0.5, 1], [-0.5, -1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  );

  // SHOT 5: The threat (17-20s, frames 510-599)
  shotCamPosRefs[5].set(
    interpolate(shot5Progress, [0, 1], [-1, -1.5], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
    interpolate(shot5Progress, [0, 1], [1.8, 1.5], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
    interpolate(shot5Progress, [0, 1], [1.5, 0.8], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  );
  shotTargetRefs[5].set(
    interpolate(shot5Progress, [0, 1], [0, -0.2], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
    interpolate(shot5Progress, [0, 1], [1.3, 1.1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
    interpolate(shot5Progress, [0, 1], [0.2, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  );

  // Determine active shot index from current frame
  let shotIndex: number;
  if (frame < 120) {
    shotIndex = 0;
  } else if (frame < 240) {
    shotIndex = 1;
  } else if (frame < 360) {
    shotIndex = 2;
  } else if (frame < 435) {
    shotIndex = 3;
  } else if (frame < 510) {
    shotIndex = 4;
  } else {
    shotIndex = 5;
  }

  const camPos = shotCamPosRefs[shotIndex];
  const target = shotTargetRefs[shotIndex];

  // Smooth camera movement - applied deterministically per frame
  camera.position.lerp(camPos, 0.08);
  targetRef.current.lerp(target, 0.08);
  camera.lookAt(targetRef.current);

  return null;
}