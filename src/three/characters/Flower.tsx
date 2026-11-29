import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { interpolate, spring } from 'remotion';
import * as THREE from 'three';

interface FlowerProps {
  frame: number;
  shot1Progress: number;
  shot2Progress: number;
  shot3Progress: number;
  overallProgress: number;
}

export function Flower({ frame, shot1Progress, shot2Progress, shot3Progress, overallProgress }: FlowerProps) {
  const flowerRef = useRef<THREE.Group>(null);
  const petalsRef = useRef<THREE.Mesh[]>([]);
  const coreRef = useRef<THREE.Mesh>(null);
  const stemRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);

  // Flower glow animation - starts in shot 2
  const glowIntensity = interpolate(frame, [120, 280], [0.3, 3.0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Petal bloom
  const bloomScale = interpolate(frame, [120, 240], [0.5, 1.0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  useFrame(() => {
    // Sway
    if (flowerRef.current) {
      flowerRef.current.rotation.x = Math.sin(frame * 0.005) * 0.03;
      flowerRef.current.rotation.z = Math.cos(frame * 0.007) * 0.03;
    }

    // Bloom animation
    if (petalsRef.current) {
      petalsRef.current.forEach((petal: THREE.Mesh, i: number) => {
        petal.scale.setScalar(bloomScale * (0.9 + i * 0.02));
      });
    }

    // Core pulse
    if (coreRef.current) {
      const pulse = 1 + Math.sin(frame * 0.1) * 0.1;
      coreRef.current.scale.setScalar(pulse * bloomScale);
    }

    // Glow sphere
    if (glowRef.current) {
      const pulseScale = 1 + Math.sin(frame * 0.15) * 0.2;
      glowRef.current.scale.setScalar(pulseScale * glowIntensity * 0.5 + 0.5);
      const glowMaterial = glowRef.current.material as THREE.MeshBasicMaterial;
      if (glowMaterial) {
        glowMaterial.opacity = 0.15 + glowIntensity * 0.2;
      }
    }
  });

  return (
    <group ref={flowerRef} position={[-1, 0, 1.5]}>
      {/* Glow sphere */}
      <mesh
        ref={glowRef}
        geometry={useMemo(() => new THREE.SphereGeometry(1.2, 16, 16), [])}
        material={useMemo(() => new THREE.MeshBasicMaterial({
          color: '#00ffff',
          transparent: true,
          opacity: 0.15,
          side: THREE.BackSide,
        }), [])}
      />

      {/* Violet glow sphere */}
      <mesh
        geometry={useMemo(() => new THREE.SphereGeometry(1.8, 16, 16), [])}
        material={useMemo(() => new THREE.MeshBasicMaterial({
          color: '#8844ff',
          transparent: true,
          opacity: 0.08,
          side: THREE.BackSide,
        }), [])}
        scale={glowIntensity * 0.5 + 0.5}
      />

      {/* Stem */}
      <mesh
        ref={stemRef}
        castShadow
        receiveShadow
        geometry={useMemo(() => new THREE.CylinderGeometry(0.06, 0.08, 1.2, 8), [])}
        material={useMemo(() => new THREE.MeshStandardMaterial({
          color: '#2d4a2d',
          roughness: 0.8,
          metalness: 0.1,
        }), [])}
        position={[0, 0.6, 0]}
      />

      {/* Leaves */}
      <group>
        <mesh castShadow receiveShadow position={[-0.15, 0.3, 0]} rotation={[0, 0, -0.4]}>
          <coneGeometry args={[0.15, 0.5, 8]} />
          <meshStandardMaterial color="#2d5a2d" roughness={0.9} metalness={0.05} />
        </mesh>
        <mesh castShadow receiveShadow position={[0.15, 0.4, 0]} rotation={[0, 0, 0.4]}>
          <coneGeometry args={[0.12, 0.4, 8]} />
          <meshStandardMaterial color="#2d5a2d" roughness={0.9} metalness={0.05} />
        </mesh>
      </group>

      {/* Petals */}
      <group>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh
            key={i}
            ref={(el) => { if (el) petalsRef.current[i] = el; }}
            castShadow
            receiveShadow
            rotation={[0, (i * Math.PI / 3), 0]}
            position={[0, 1.2, 0]}
            scale={bloomScale}
          >
            <coneGeometry args={[0.35, 0.9, 8]} />
            <meshStandardMaterial
              color="#ffffff"
              emissive="#88ffff"
              emissiveIntensity={0.3}
              roughness={0.2}
              metalness={0.1}
              transparent
              opacity={0.95}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}
      </group>

      {/* Core */}
      <mesh
        ref={coreRef}
        castShadow
        geometry={useMemo(() => new THREE.SphereGeometry(0.18, 16, 16), [])}
        material={useMemo(() => new THREE.MeshStandardMaterial({
          color: '#ffcc00',
          emissive: '#ffcc00',
          emissiveIntensity: 1.5,
          roughness: 0.1,
          metalness: 0.8,
        }), [])}
        position={[0, 1.35, 0]}
        scale={bloomScale}
      />

      {/* Inner core glow */}
      <mesh
        geometry={useMemo(() => new THREE.SphereGeometry(0.12, 16, 16), [])}
        material={useMemo(() => new THREE.MeshBasicMaterial({
          color: '#ffff88',
          transparent: true,
          opacity: 0.8,
        }), [])}
        position={[0, 1.35, 0]}
        scale={bloomScale * 0.8}
      />
    </group>
  );
}