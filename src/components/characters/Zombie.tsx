import React, { useMemo, useRef, useEffect } from 'react';
import { useCurrentFrame, useVideoConfig, interpolate } from 'remotion';
import * as THREE from 'three';

interface ZombieProps {
  frame: number;
  shot1Progress: number;
  shot2Progress: number;
  shot3Progress: number;
  shot4Progress: number;
  shot5Progress: number;
  overallProgress: number;
}

export function Zombie({
  frame,
  shot1Progress,
  shot2Progress,
  shot3Progress,
  shot4Progress,
  shot5Progress,
  overallProgress
}: ZombieProps) {
  const zombies = useMemo(() => [
    { id: 0, isPrimary: true, startPos: [-2, 0, 8] as const, walkSpeed: 0.008 },
    { id: 1, isPrimary: false, startPos: [3, 0, 12] as const, walkSpeed: 0.006 },
    { id: 2, isPrimary: false, startPos: [-5, 0, 15] as const, walkSpeed: 0.005 },
  ], []);

  return (
    <group>
      {zombies.map((zombie) => (
        <ZombieInstance
          key={zombie.id}
          zombie={zombie}
          frame={frame}
          shot4Progress={shot4Progress}
          shot5Progress={shot5Progress}
          overallProgress={overallProgress}
        />
      ))}
    </group>
  );
}

function ZombieInstance({ zombie, frame, shot4Progress, shot5Progress, overallProgress }: {
  zombie: { id: number; isPrimary: boolean; startPos: readonly [number, number, number]; walkSpeed: number },
  frame: number,
  shot4Progress: number,
  shot5Progress: number,
  overallProgress: number
}) {
  const groupRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftEyeRef = useRef<THREE.Mesh>(null);
  const rightEyeRef = useRef<THREE.Mesh>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const leftArmRef = useRef<THREE.Mesh>(null);
  const rightArmRef = useRef<THREE.Mesh>(null);

  const isPrimary = zombie.isPrimary;

  // UseCurrentFrame from Remotion for deterministic frame access
  const currentFrame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const walkCycle = currentFrame * 0.05;
  const leftLegSwing = Math.sin(walkCycle) * 0.4;
  const rightLegSwing = Math.sin(walkCycle + Math.PI) * 0.4;
  const leftArmSwing = Math.sin(walkCycle + Math.PI) * 0.25;
  const rightArmSwing = Math.sin(walkCycle) * 0.25;

  let posX = zombie.startPos[0];
  let posZ = zombie.startPos[2];

  if (isPrimary) {
    if (overallProgress > 360/600 && overallProgress < 510/600) {
      const progress = (overallProgress - 360/600) / (150/600);
      posZ = interpolate(progress, [0, 0.3], [zombie.startPos[2], zombie.startPos[2] - 3], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
      if (progress > 0.6) {
        posX = interpolate(progress, [0.6, 1], [zombie.startPos[0], 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
        posZ = interpolate(progress, [0.6, 1], [zombie.startPos[2] - 3, -2], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
      }
    }
  } else {
    // Deterministic walk: replaced Math.sin(frame * 0.01) with currentFrame-based walk
    posX = zombie.startPos[0] + Math.sin(currentFrame * 0.05) * 0.5;
    posZ = zombie.startPos[2] + Math.cos(currentFrame * 0.05) * 0.5;
  }

  const headTurnY = isPrimary && overallProgress > 360/600 && overallProgress < 510/600
    ? interpolate((overallProgress - 360/600) / (150/600), [0.4, 0.6], [0, -Math.PI / 2], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
    : 0;

  const walkActive = overallProgress < 510/600 ? 1 : 0;

  const skinMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: 0x91A99A,
    roughness: 0.8,
    metalness: 0.1,
  }), []);

  const clothingMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: 0x4A4A4A,
    roughness: 0.9,
    metalness: 0.05,
  }), []);

  const eyeMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: 0x8F2525,
    roughness: 0.1,
    metalness: 0.8,
    emissive: 0x8F2525,
    emissiveIntensity: 0.5,
  }), []);

  const geometries = useMemo(() => ({
    head: new THREE.SphereGeometry(0.18, 16, 16),
    body: new THREE.CapsuleGeometry(0.15, 0.5, 8, 16),
    arm: new THREE.CapsuleGeometry(0.05, 0.4, 8, 16),
    leg: new THREE.CapsuleGeometry(0.06, 0.5, 8, 16),
    hand: new THREE.SphereGeometry(0.05, 8, 8),
    foot: new THREE.CapsuleGeometry(0.07, 0.15, 8, 16),
    eye: new THREE.SphereGeometry(0.035, 8, 8),
  }), []);

  // Deterministic ref updates based on current frame - replaced useFrame() hook
  useEffect(() => {
    if (groupRef.current) {
      groupRef.current.position.x = posX;
      groupRef.current.position.z = posZ;
      groupRef.current.position.y = 0;
    }

    if (headRef.current) {
      headRef.current.rotation.y = headTurnY;
    }

    if (leftLegRef.current && rightLegRef.current) {
      leftLegRef.current.rotation.x = leftLegSwing * walkActive;
      rightLegRef.current.rotation.x = rightLegSwing * walkActive;
    }

    if (leftArmRef.current && rightArmRef.current) {
      leftArmRef.current.rotation.x = leftArmSwing * walkActive;
      rightArmRef.current.rotation.x = rightArmSwing * walkActive;
    }

    const eyeGlowIntensity = isPrimary && overallProgress > 450/600 && overallProgress < 510/600 ? 2.0 : 0.5;
    if (leftEyeRef.current && leftEyeRef.current.material) {
      (leftEyeRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = eyeGlowIntensity;
    }
    if (rightEyeRef.current && rightEyeRef.current.material) {
      (rightEyeRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = eyeGlowIntensity;
    }
  }, [currentFrame]);

  return (
    <group ref={groupRef}>
      <group ref={headRef} position={[0, 2.2, 0]}>
        <mesh castShadow receiveShadow>
          <sphereGeometry args={[0.18, 16, 16]} />
          <meshStandardMaterial color="#91A99A" roughness={0.8} metalness={0.1} />
        </mesh>

        <mesh ref={leftEyeRef} position={[-0.045, 0.02, 0.16]} castShadow>
          <sphereGeometry args={[0.035, 8, 8]} />
          <meshStandardMaterial color="#8F2525" roughness={0.1} metalness={0.8} emissive="#8F2525" emissiveIntensity={0.5} />
        </mesh>
        <mesh ref={rightEyeRef} position={[0.045, 0.02, 0.16]} castShadow>
          <sphereGeometry args={[0.035, 8, 8]} />
          <meshStandardMaterial color="#8F2525" roughness={0.1} metalness={0.8} emissive="#8F2525" emissiveIntensity={0.5} />
        </mesh>
      </group>

      <mesh castShadow receiveShadow position={[0, 1.2, 0]}>
        <meshStandardMaterial color="#4A4A4A" roughness={0.9} metalness={0.05} />
        <capsuleGeometry args={[0.15, 0.5, 8, 16]} />
      </mesh>

      <group position={[-0.25, 1.4, 0]}>
        <mesh ref={leftArmRef} castShadow receiveShadow>
          <meshStandardMaterial color="#4A4A4A" roughness={0.9} metalness={0.05} />
          <capsuleGeometry args={[0.05, 0.4, 8, 16]} />
        </mesh>
      </group>
      <group position={[0.25, 1.4, 0]}>
        <mesh ref={rightArmRef} castShadow receiveShadow>
          <meshStandardMaterial color="#4A4A4A" roughness={0.9} metalness={0.05} />
          <capsuleGeometry args={[0.05, 0.4, 8, 16]} />
        </mesh>
      </group>

      <group position={[-0.1, 0.5, 0]}>
        <mesh ref={leftLegRef} castShadow receiveShadow>
          <meshStandardMaterial color="#343B45" roughness={0.7} metalness={0.05} />
          <capsuleGeometry args={[0.06, 0.5, 8, 16]} />
        </mesh>
      </group>
      <group position={[0.1, 0.5, 0]}>
        <mesh ref={rightLegRef} castShadow receiveShadow>
          <meshStandardMaterial color="#343B45" roughness={0.7} metalness={0.05} />
          <capsuleGeometry args={[0.06, 0.5, 8, 16]} />
        </mesh>
      </group>
    </group>
  );
}