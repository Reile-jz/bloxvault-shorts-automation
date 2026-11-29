import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { interpolate } from 'remotion';
import * as THREE from 'three';

interface DigitalClockProps {
  frame: number;
  shot1Progress: number;
}

export function DigitalClock({ frame, shot1Progress }: DigitalClockProps) {
  const clockRef = useRef<THREE.Group>(null);
  const faceRef = useRef<THREE.Mesh>(null);

  // Clock vibrates/rings in shot 1
  const vibrateAmount = shot1Progress > 0.1 && shot1Progress < 0.3 
    ? Math.sin(frame * 0.5) * 0.005 
    : 0;

  // Time display - shows 7:00 AM
  const hours = 7;
  const minutes = 0;
  const timeString = `${hours}:${minutes.toString().padStart(2, '0')}`;

  const clockGeometry = useMemo(() => new THREE.BoxGeometry(0.12, 0.08, 0.05), []);
  const clockBodyMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#1A1A1A',
    roughness: 0.3,
    metalness: 0.2,
  }), []);

  const clockFaceMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#000000',
    roughness: 0.1,
    metalness: 0.8,
  }), []);

  const digitMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#FF3333',
    roughness: 0.1,
    metalness: 0.8,
    emissive: '#FF3333',
    emissiveIntensity: 1.0,
  }), []);

  // Vibrate animation
  useFrame(() => {
    if (clockRef.current) {
      clockRef.current.position.x = vibrateAmount;
    }
  });

  return (
    <group ref={clockRef} position={[0, 0, 0]}>
      {/* Clock body */}
      <mesh geometry={new THREE.BoxGeometry(0.12, 0.08, 0.05)} material={new THREE.MeshStandardMaterial({ color: '#1A1A1A', roughness: 0.3, metalness: 0.2 })} castShadow position={[0, 0, 0]} />

      {/* Clock face */}
      <mesh 
        ref={faceRef}
        geometry={new THREE.PlaneGeometry(0.1, 0.06)} 
        material={clockFaceMaterial} 
        position={[0, 0, 0.026]} 
      />

      {/* Time display - simplified as glowing rectangles */}
      <group position={[-0.03, 0, 0.027]}>
        {/* Hours - 7 */}
        <mesh geometry={new THREE.BoxGeometry(0.015, 0.025, 0.005)} material={new THREE.MeshStandardMaterial({ color: '#FF3333', roughness: 0.1, metalness: 0.8, emissive: '#FF3333', emissiveIntensity: 1.0 })} position={[-0.02, 0.01, 0]} />
        <mesh geometry={new THREE.BoxGeometry(0.015, 0.01, 0.005)} material={new THREE.MeshStandardMaterial({ color: '#FF3333', roughness: 0.1, metalness: 0.8, emissive: '#FF3333', emissiveIntensity: 1.0 })} position={[-0.02, -0.015, 0]} />
        <mesh geometry={new THREE.BoxGeometry(0.015, 0.01, 0.005)} material={new THREE.MeshStandardMaterial({ color: '#FF3333', roughness: 0.1, metalness: 0.8, emissive: '#FF3333', emissiveIntensity: 1.0 })} position={[-0.02, -0.04, 0]} />
        
        {/* Colon */}
        <mesh geometry={new THREE.BoxGeometry(0.005, 0.005, 0.005)} material={new THREE.MeshStandardMaterial({ color: '#FF3333', roughness: 0.1, metalness: 0.8, emissive: '#FF3333', emissiveIntensity: 1.0 })} position={[0, 0.01, 0]} />
        <mesh geometry={new THREE.BoxGeometry(0.005, 0.005, 0.005)} material={new THREE.MeshStandardMaterial({ color: '#FF3333', roughness: 0.1, metalness: 0.8, emissive: '#FF3333', emissiveIntensity: 1.0 })} position={[0, -0.02, 0]} />
        
        {/* Minutes - 00 */}
        <mesh geometry={new THREE.BoxGeometry(0.015, 0.025, 0.005)} material={new THREE.MeshStandardMaterial({ color: '#FF3333', roughness: 0.1, metalness: 0.8, emissive: '#FF3333', emissiveIntensity: 1.0 })} position={[0.03, 0.01, 0]} />
        <mesh geometry={new THREE.BoxGeometry(0.015, 0.01, 0.005)} material={new THREE.MeshStandardMaterial({ color: '#FF3333', roughness: 0.1, metalness: 0.8, emissive: '#FF3333', emissiveIntensity: 1.0 })} position={[0.03, -0.015, 0]} />
        <mesh geometry={new THREE.BoxGeometry(0.015, 0.01, 0.005)} material={new THREE.MeshStandardMaterial({ color: '#FF3333', roughness: 0.1, metalness: 0.8, emissive: '#FF3333', emissiveIntensity: 1.0 })} position={[0.03, -0.04, 0]} />
        <mesh geometry={new THREE.BoxGeometry(0.015, 0.025, 0.005)} material={new THREE.MeshStandardMaterial({ color: '#FF3333', roughness: 0.1, metalness: 0.8, emissive: '#FF3333', emissiveIntensity: 1.0 })} position={[0.06, 0.01, 0]} />
        <mesh geometry={new THREE.BoxGeometry(0.015, 0.01, 0.005)} material={new THREE.MeshStandardMaterial({ color: '#FF3333', roughness: 0.1, metalness: 0.8, emissive: '#FF3333', emissiveIntensity: 1.0 })} position={[0.06, -0.015, 0]} />
        <mesh geometry={new THREE.BoxGeometry(0.015, 0.01, 0.005)} material={new THREE.MeshStandardMaterial({ color: '#FF3333', roughness: 0.1, metalness: 0.8, emissive: '#FF3333', emissiveIntensity: 1.0 })} position={[0.06, -0.04, 0]} />
      </group>
    </group>
  );
}