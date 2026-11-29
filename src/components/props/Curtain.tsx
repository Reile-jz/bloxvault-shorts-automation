import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { interpolate } from 'remotion';
import * as THREE from 'three';

interface CurtainProps {
  side: 'left' | 'right';
  frame: number;
  shot3Progress: number;
}

export function Curtain({ side, frame, shot3Progress }: CurtainProps) {
  const curtainRef = useRef<THREE.Mesh>(null);

  // Curtain opens in shot 3 (frames 240-359)
  const openProgress = shot3Progress;

  const curtainGeometry = useMemo(() => new THREE.PlaneGeometry(1.3, 1.8), []);
  const curtainMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#2A2A3A',
    roughness: 0.9,
    metalness: 0.05,
    side: THREE.DoubleSide,
  }), []);

  const startX = side === 'left' ? -0.65 : 0.65;
  const endX = side === 'left' ? -1.5 : 1.5;

  const currentX = interpolate(shot3Progress, [0, 1], [startX, endX], { 
    extrapolateLeft: 'clamp', 
    extrapolateRight: 'clamp' 
  });

  useFrame(() => {
    if (curtainRef.current) {
      curtainRef.current.position.x = currentX;
    }
  });

  return (
    <mesh
      ref={curtainRef}
      geometry={curtainGeometry}
      material={curtainMaterial}
      position={[0, 0, 0.06]}
      castShadow
      receiveShadow
    />
  );
}

export function Curtains({ frame, shot3Progress }: { frame: number; shot3Progress: number }) {
  return (
    <group>
      <Curtain side="left" frame={frame} shot3Progress={shot3Progress} />
      <Curtain side="right" frame={frame} shot3Progress={shot3Progress} />
    </group>
  );
}