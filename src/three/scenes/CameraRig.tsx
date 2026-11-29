import React, { useRef, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { interpolate, spring } from 'remotion';
import * as THREE from 'three';

interface CameraRigProps {
  frame: number;
  shot1Progress: number;
  shot2Progress: number;
  shot3Progress: number;
  overallProgress: number;
}

export function CameraRig({ frame, shot1Progress, shot2Progress, shot3Progress, overallProgress }: CameraRigProps) {
  const { camera } = useThree();
  const targetRef = useRef(new THREE.Vector3());

  useFrame(() => {
    // Camera positions for each shot
    // Shot 1: Wide establishing shot, tracking robot
    const shot1CamPos = new THREE.Vector3(
      interpolate(shot1Progress, [0, 1], [-15, -12]),
      interpolate(shot1Progress, [0, 1], [6, 5]),
      interpolate(shot1Progress, [0, 1], [18, 15])
    );
    const shot1Target = new THREE.Vector3(
      interpolate(shot1Progress, [0, 1], [-8, -4]),
      1.5,
      interpolate(shot1Progress, [0, 1], [0, 2])
    );

    // Shot 2: Medium shot, push-in
    const shot2CamPos = new THREE.Vector3(
      interpolate(shot2Progress, [0, 1], [-8, -5]),
      interpolate(shot2Progress, [0, 1], [4, 3]),
      interpolate(shot2Progress, [0, 1], [10, 6])
    );
    const shot2Target = new THREE.Vector3(
      interpolate(shot2Progress, [0, 1], [-4, -2]),
      1.2,
      interpolate(shot2Progress, [0, 1], [2, 1.5])
    );

    // Shot 3: Close-up on flower
    const shot3CamPos = new THREE.Vector3(
      interpolate(shot3Progress, [0, 1], [-3, -2]),
      interpolate(shot3Progress, [0, 1], [2.5, 2]),
      interpolate(shot3Progress, [0, 1], [4, 2.5])
    );
    const shot3Target = new THREE.Vector3(
      interpolate(shot3Progress, [0, 1], [-1.5, -1]),
      0.5,
      interpolate(shot3Progress, [0, 1], [1.5, 1])
    );

    // Determine active shot
    let camPos: THREE.Vector3;
    let target: THREE.Vector3;

    if (frame < 120) {
      camPos = shot1CamPos;
      target = shot1Target;
    } else if (frame < 240) {
      camPos = shot2CamPos;
      target = shot2Target;
    } else {
      camPos = shot3CamPos;
      target = shot3Target;
    }

    // Smooth camera movement
    camera.position.lerp(camPos, 0.05);
    targetRef.current.lerp(target, 0.05);
    camera.lookAt(targetRef.current);
  });

  return null;
}