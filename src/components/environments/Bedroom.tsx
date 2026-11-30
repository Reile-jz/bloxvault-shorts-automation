import React, { useMemo } from 'react';
import * as THREE from 'three';

export function Bedroom() {
  // Floor
  const floorGeometry = useMemo(() => new THREE.PlaneGeometry(10, 10), []);
  const floorMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#3A3A3A',
    roughness: 0.9,
    metalness: 0.05,
  }), []);

  // Walls
  const wallGeometry = useMemo(() => new THREE.BoxGeometry(10, 5, 0.1), []);
  const wallMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#4A4A4A',
    roughness: 0.8,
    metalness: 0.05,
  }), []);

  // Bed
  const bedFrameGeometry = useMemo(() => new THREE.BoxGeometry(2.5, 0.1, 1.8), []);
  const bedFrameMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#3A3A3A',
    roughness: 0.7,
    metalness: 0.1,
  }), []);

  const mattressGeometry = useMemo(() => new THREE.BoxGeometry(2.3, 0.25, 1.6), []);
  const mattressMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#FFF8E7',
    roughness: 0.9,
    metalness: 0.05,
  }), []);

  const pillowGeometry = useMemo(() => new THREE.BoxGeometry(0.6, 0.15, 0.4), []);
  const pillowMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#FFF0E0',
    roughness: 0.8,
    metalness: 0.05,
  }), []);

  // Bedside table
  const tableGeometry = useMemo(() => new THREE.BoxGeometry(0.5, 0.6, 0.5), []);
  const tableMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#4A4540',
    roughness: 0.7,
    metalness: 0.1,
  }), []);

  // Alarm clock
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

  // Window
  const windowFrameGeometry = useMemo(() => new THREE.BoxGeometry(2.5, 1.8, 0.05), []);
  const windowFrameMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#4A4540',
    roughness: 0.6,
    metalness: 0.1,
  }), []);

  const glassGeometry = useMemo(() => new THREE.PlaneGeometry(2.3, 1.6), []);
  const glassMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#88CCFF',
    roughness: 0.1,
    metalness: 0.9,
    transparent: true,
    opacity: 0.3,
    side: THREE.DoubleSide,
  }), []);

  // Curtains - two panels that slide sideways
  const curtainGeometry = useMemo(() => new THREE.PlaneGeometry(1.3, 1.8), []);
  const curtainMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#2A2A3A',
    roughness: 0.9,
    metalness: 0.05,
    side: THREE.DoubleSide,
  }), []);

  // Bedroom door
  const doorGeometry = useMemo(() => new THREE.BoxGeometry(0.9, 2.1, 0.05), []);
  const doorMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#4A4540',
    roughness: 0.6,
    metalness: 0.1,
  }), []);

  // Floor rug
  const rugGeometry = useMemo(() => new THREE.PlaneGeometry(2, 1.5), []);
  const rugMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#2A2A2A',
    roughness: 0.95,
    metalness: 0.05,
    side: THREE.DoubleSide,
  }), []);

  // Side walls (shared by left and right) - memoized, reused across frames
  const sideWallGeometry = useMemo(() => new THREE.BoxGeometry(0.1, 5, 10), []);

  // Ceiling - memoized
  const ceilingGeometry = useMemo(() => new THREE.PlaneGeometry(10, 10), []);
  const ceilingMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#3A3A3A',
    roughness: 0.9,
    metalness: 0.05,
  }), []);

  // Clock face - memoized
  const clockFaceGeometry = useMemo(() => new THREE.PlaneGeometry(0.1, 0.06), []);

  // Wardrobe - memoized
  const wardrobeGeometry = useMemo(() => new THREE.BoxGeometry(1.5, 2, 0.6), []);
  const wardrobeMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#4A4540',
    roughness: 0.7,
    metalness: 0.1,
  }), []);

  // Chair - memoized
  const chairSeatGeometry = useMemo(() => new THREE.CylinderGeometry(0.3, 0.3, 0.05, 8), []);
  const chairSeatMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#3A3A3A',
    roughness: 0.8,
    metalness: 0.1,
  }), []);
  const chairBackGeometry = useMemo(() => new THREE.BoxGeometry(0.5, 0.5, 0.05), []);
  const chairBackMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#4A4540',
    roughness: 0.7,
    metalness: 0.1,
  }), []);

  return (
    <group>
      {/* Floor */}
      <mesh geometry={floorGeometry} material={floorMaterial} receiveShadow position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} />

      {/* Walls */}
      {/* Back wall (with window) */}
      <mesh geometry={wallGeometry} material={wallMaterial} receiveShadow position={[0, 2.5, -5]} />
      {/* Front wall (with door) */}
      <mesh geometry={wallGeometry} material={wallMaterial} receiveShadow position={[0, 2.5, 5]} />
      {/* Left wall */}
      <mesh geometry={sideWallGeometry} material={wallMaterial} receiveShadow position={[-5, 2.5, 0]} rotation={[0, Math.PI / 2, 0]} />
      {/* Right wall */}
      <mesh geometry={sideWallGeometry} material={wallMaterial} receiveShadow position={[5, 2.5, 0]} rotation={[0, Math.PI / 2, 0]} />

      {/* Ceiling */}
      <mesh geometry={ceilingGeometry} material={ceilingMaterial} receiveShadow position={[0, 5, 0]} rotation={[Math.PI / 2, 0, 0]} />

      {/* Bed */}
      <group position={[-2, 0, -2]}>
        {/* Bed frame */}
        <mesh geometry={bedFrameGeometry} material={bedFrameMaterial} castShadow receiveShadow position={[0, 0.05, 0]} />
        {/* Mattress */}
        <mesh geometry={mattressGeometry} material={mattressMaterial} castShadow receiveShadow position={[0, 0.225, 0]} />
        {/* Pillows */}
        <mesh geometry={pillowGeometry} material={pillowMaterial} castShadow receiveShadow position={[-0.7, 0.4, 0.6]} />
        <mesh geometry={pillowGeometry} material={pillowMaterial} castShadow receiveShadow position={[0.7, 0.4, 0.6]} />
        {/* Rug */}
        <mesh geometry={rugGeometry} material={rugMaterial} receiveShadow position={[0, 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]} />
      </group>

      {/* Bedside table with alarm clock */}
      <group position={[1.5, 0, -2]}>
        <mesh geometry={tableGeometry} material={tableMaterial} castShadow receiveShadow position={[0, 0.3, 0]} />
        <mesh geometry={clockGeometry} material={clockBodyMaterial} castShadow position={[0, 0.64, -0.15]} />
        <mesh geometry={clockFaceGeometry} material={clockFaceMaterial} position={[0, 0.64, -0.174]} />
      </group>

      {/* Window */}
      <group position={[0, 2.5, -4.975]}>
        {/* Window frame */}
        <mesh geometry={windowFrameGeometry} material={windowFrameMaterial} receiveShadow />
        {/* Glass */}
        <mesh geometry={glassGeometry} material={glassMaterial} position={[0, 0, 0.03]} />
        {/* Curtains - left panel */}
        <mesh geometry={curtainGeometry} material={curtainMaterial} position={[-0.65, 0, 0.06]} />
        {/* Curtain right panel */}
        <mesh position={[0.65, 0, 0.06]} geometry={curtainGeometry} material={curtainMaterial} />
      </group>

      {/* Door */}
      <mesh geometry={doorGeometry} material={doorMaterial} receiveShadow position={[0, 1.05, 4.975]} />

      {/* Additional furniture - wardrobe */}
      <mesh geometry={wardrobeGeometry} material={wardrobeMaterial} castShadow receiveShadow position={[-4, 1, 3.5]} />
      {/* Chair */}
      <mesh geometry={chairSeatGeometry} material={chairSeatMaterial} castShadow receiveShadow position={[3, 0.025, 3]} />
      <mesh geometry={chairBackGeometry} material={chairBackMaterial} castShadow receiveShadow position={[3, 0.3, 3]} />
    </group>
  );
}