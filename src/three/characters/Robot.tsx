import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { interpolate, spring } from 'remotion';
import * as THREE from 'three';

interface RobotProps {
  frame: number;
  shot1Progress: number;
  shot2Progress: number;
  shot3Progress: number;
  overallProgress: number;
}

export function Robot({ frame, shot1Progress, shot2Progress, shot3Progress, overallProgress }: RobotProps) {
  const robotRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Mesh>(null);
  const rightArmRef = useRef<THREE.Mesh>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const bodyRef = useRef<THREE.Mesh>(null);
  const eyeRef = useRef<THREE.Mesh>(null);
  const antennaRef = useRef<THREE.Group>(null);

  // Walking cycle - only in shot 1
  const walkCycle = frame * 0.025;

  // Robot position - moves forward in shot 1
  const robotX = interpolate(shot1Progress, [0, 1], [-10, -2], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const robotZ = 0;

  // Head turn - in shot 2
  const headTurnY = interpolate(shot2Progress, [0, 1], [0, Math.PI / 3], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  // Body lean - in shot 2
  const bodyLeanX = interpolate(shot2Progress, [0, 1], [0, -0.15], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  // Cautious step forward - in shot 2
  const stepForward = interpolate(shot2Progress, [0.5, 1], [0, 1.5], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  // Eye glow pulse
  const eyeGlow = spring({ frame, fps: 30, config: { stiffness: 100, damping: 20 } }) * 0.5 + 0.5;

  useFrame(() => {
    if (robotRef.current) {
      robotRef.current.position.x = robotX - stepForward;
      robotRef.current.position.z = robotZ;
      robotRef.current.rotation.x = bodyLeanX;
    }

    // Head turn
    if (headRef.current) {
      headRef.current.rotation.y = headTurnY;
    }

    // Eye glow
    if (eyeRef.current) {
      const glowMaterial = eyeRef.current.material as THREE.MeshStandardMaterial;
      if (glowMaterial) {
        glowMaterial.emissiveIntensity = 0.5 + eyeGlow * 0.5;
      }
    }
  });

  return (
    <group ref={robotRef} position={[0, 0, 0]}>
      {/* Body/Torso */}
      <mesh
        ref={bodyRef}
        castShadow
        receiveShadow
        position={[0, 2.2, 0]}
      >
        <boxGeometry args={[1.3, 1.5, 0.9]} />
        <meshStandardMaterial
          color="#d8d8e0"
          roughness={0.3}
          metalness={0.4}
        />
      </mesh>

      {/* Head */}
      <group ref={headRef} position={[0, 3.3, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.1, 1.1, 1.1]} />
          <meshStandardMaterial
            color="#e0e0e8"
            roughness={0.25}
            metalness={0.5}
          />
        </mesh>

        {/* Eye/Visor */}
        <mesh
          ref={eyeRef}
          position={[0, 0, 0.56]}
          castShadow
        >
          <cylinderGeometry args={[0.45, 0.45, 0.15, 32]} />
          <meshStandardMaterial
            color="#00ffff"
            roughness={0.1}
            metalness={0.8}
            emissive="#00ffff"
            emissiveIntensity={0.5}
            transparent
            opacity={0.9}
          />
        </mesh>

        {/* Antenna */}
        <group position={[0.35, 0.6, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.03, 0.02, 0.6, 8]} />
            <meshStandardMaterial color="#666677" roughness={0.4} metalness={0.6} />
          </mesh>
          <mesh position={[0, 0.35, 0]} castShadow>
            <sphereGeometry args={[0.08, 8, 8]} />
            <meshStandardMaterial color="#00ffff" roughness={0.2} metalness={0.8} emissive="#00ffff" emissiveIntensity={0.3} />
          </mesh>
        </group>
      </group>

      {/* Left Arm */}
      <group position={[-0.95, 2.5, 0]}>
        <mesh
          ref={leftArmRef}
          castShadow
          receiveShadow
        >
          <capsuleGeometry args={[0.18, 0.9, 8, 16]} />
          <meshStandardMaterial color="#c8c8d0" roughness={0.35} metalness={0.45} />
        </mesh>
      </group>

      {/* Right Arm */}
      <group position={[0.95, 2.5, 0]}>
        <mesh
          ref={rightArmRef}
          castShadow
          receiveShadow
        >
          <capsuleGeometry args={[0.18, 0.9, 8, 16]} />
          <meshStandardMaterial color="#c8c8d0" roughness={0.35} metalness={0.45} />
        </mesh>
      </group>

      {/* Left Leg */}
      <group position={[-0.35, 1.0, 0]}>
        <mesh
          ref={leftLegRef}
          castShadow
          receiveShadow
        >
          <capsuleGeometry args={[0.22, 1.1, 8, 16]} />
          <meshStandardMaterial color="#b0b0b8" roughness={0.4} metalness={0.5} />
        </mesh>
        {/* Foot */}
        <mesh position={[0, -0.7, 0.15]} castShadow receiveShadow>
          <boxGeometry args={[0.35, 0.15, 0.5]} />
          <meshStandardMaterial color="#888890" roughness={0.5} metalness={0.6} />
        </mesh>
      </group>

      {/* Right Leg */}
      <group position={[0.35, 1.0, 0]}>
        <mesh
          ref={rightLegRef}
          castShadow
          receiveShadow
        >
          <capsuleGeometry args={[0.22, 1.1, 8, 16]} />
          <meshStandardMaterial color="#b0b0b8" roughness={0.4} metalness={0.5} />
        </mesh>
        {/* Foot */}
        <mesh position={[0, -0.7, 0.15]} castShadow receiveShadow>
          <boxGeometry args={[0.35, 0.15, 0.5]} />
          <meshStandardMaterial color="#888890" roughness={0.5} metalness={0.6} />
        </mesh>
      </group>

      {/* Cyan accent lights on body */}
      <mesh position={[0, 2.8, 0.5]} castShadow>
        <sphereGeometry args={[0.08, 8, 8]} />
        <meshStandardMaterial
          color="#00ffff"
          emissive="#00ffff"
          emissiveIntensity={0.8}
          transparent
          opacity={0.7}
        />
      </mesh>
      <mesh position={[0, 1.8, 0.5]} castShadow>
        <sphereGeometry args={[0.06, 8, 8]} />
        <meshStandardMaterial
          color="#00ffff"
          emissive="#00ffff"
          emissiveIntensity={0.8}
          transparent
          opacity={0.7}
        />
      </mesh>
    </group>
  );
}