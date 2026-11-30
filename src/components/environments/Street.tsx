import React, { useMemo } from 'react';
import * as THREE from 'three';
import { random } from 'remotion';
import { OverturnedCar } from '../props/OverturnedCar';

export function Street() {
  // Ground - reduced from 50x50 to 10x10 segments for GT 650M performance
  const groundGeometry = useMemo(() => new THREE.PlaneGeometry(50, 50, 10, 10), []);
  const groundMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#2A2E2A',
    roughness: 0.95,
    metalness: 0.02,
  }), []);

  // Road
  const roadGeometry = useMemo(() => new THREE.PlaneGeometry(12, 50), []);
  const roadMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#1A1A1A',
    roughness: 0.9,
    metalness: 0.05,
  }), []);

  // Sidewalks
  const sidewalkGeometry = useMemo(() => new THREE.BoxGeometry(3, 0.15, 50), []);
  const sidewalkMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#3A3A3A',
    roughness: 0.9,
    metalness: 0.05,
  }), []);

  // Houses
  const houseGeometry = useMemo(() => new THREE.BoxGeometry(6, 5, 6), []);
  const houseMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#3A3A3A',
    roughness: 0.8,
    metalness: 0.1,
  }), []);

  const roofGeometry = useMemo(() => new THREE.ConeGeometry(4.5, 2, 4), []);
  const roofMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#2A2A2A',
    roughness: 0.9,
    metalness: 0.05,
  }), []);

  // Parked cars
  const carBodyGeometry = useMemo(() => new THREE.BoxGeometry(1.8, 0.8, 4), []);
  const carBodyMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#2A2A2A',
    roughness: 0.7,
    metalness: 0.3,
  }), []);

  const carWindowGeometry = useMemo(() => new THREE.BoxGeometry(1.6, 0.5, 3.5), []);
  const carWindowMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#1A1A2A',
    roughness: 0.1,
    metalness: 0.9,
    transparent: true,
    opacity: 0.4,
  }), []);

  // Debris
  const debrisGeometry = useMemo(() => new THREE.DodecahedronGeometry(1, 0), []);
  const debrisMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#3A3A3A',
    roughness: 0.9,
    metalness: 0.1,
  }), []);

  // Smoke particles
  const smokeGeometry = useMemo(() => new THREE.SphereGeometry(2, 8, 8), []);
  const smokeMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#2A2A2A',
    roughness: 1,
    metalness: 0,
    transparent: true,
    opacity: 0.15,
    side: THREE.DoubleSide,
  }), []);

  // Atmospheric haze - memoized so a stable instance is reused across frames
  const hazeGeometry = useMemo(() => new THREE.PlaneGeometry(100, 100), []);
  const hazeMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#2A2E3A',
    transparent: true,
    opacity: 0.08,
    side: THREE.DoubleSide,
    depthWrite: false,
  }), []);

  // Debris positions
  const debrisPositions = useMemo(() => [
    [-2, 0.5, 2], [4, 0.3, 5], [-6, 0.7, -2], [8, 0.4, 8],
    [-10, 0.5, -5], [12, 0.3, -8], [-12, 0.6, 12], [5, 0.4, -12],
    [15, 0.5, 5], [-8, 0.4, -10], [10, 0.5, 15], [-15, 0.3, -15],
  ] as const, []);

  // House positions - reduced
  const housePositions = useMemo(() => [
    [-15, 2.5, -15], [15, 2.5, -15], [15, 2.5, 15], [-15, 2.5, 15],
    [-25, 2.5, 0], [25, 2.5, 0],
  ] as const, []);

  // Car positions - reduced
  const carPositions = useMemo(() => [
    [4, 0.4, -10], [-8, 0.4, -5], [10, 0.4, -15], [-12, 0.4, 10],
  ] as const, []);

  return (
    <group>
      {/* Ground */}
      <mesh geometry={groundGeometry} material={groundMaterial} receiveShadow position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} />

      {/* Road */}
      <mesh geometry={roadGeometry} material={roadMaterial} receiveShadow position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} />

      {/* Sidewalks */}
      <mesh geometry={sidewalkGeometry} material={sidewalkMaterial} receiveShadow position={[-7.5, 0.075, 0]} />
      <mesh geometry={sidewalkGeometry} material={sidewalkMaterial} receiveShadow position={[7.5, 0.075, 0]} />

      {/* Houses */}
      {housePositions.map((pos, i) => (
        <group key={i} position={pos}>
          <mesh geometry={houseGeometry} material={houseMaterial} castShadow receiveShadow position={[0, 2.5, 0]} />
          <mesh geometry={roofGeometry} material={roofMaterial} castShadow receiveShadow position={[0, 5.5, 0]} />
        </group>
      ))}

      {/* Parked cars */}
      {carPositions.map((pos, i) => (
        <group key={i} position={pos}>
          <mesh geometry={carBodyGeometry} material={carBodyMaterial} castShadow receiveShadow position={[0, 0.4, 0]} />
          <mesh geometry={carWindowGeometry} material={carWindowMaterial} position={[0, 0.7, 0]} />
        </group>
      ))}

      {/* Overturned car */}
      <OverturnedCar position={[-2, 0, 5]} />

      {/* Debris - reduced count */}
      {debrisPositions.slice(0, 8).map((pos, i) => (
        <mesh
          key={i}
          geometry={debrisGeometry}
          material={debrisMaterial}
          castShadow
          receiveShadow
          position={pos}
          rotation={[random('street-debris-rotation-' + i), random('street-debris-rotation-' + i), random('street-debris-rotation-' + i)]}
          scale={[0.5 + random('street-debris-scale-' + i) * 0.5, 0.5 + random('street-debris-scale-' + i) * 0.5, 0.5 + random('street-debris-scale-' + i) * 0.5]}
        />
      ))}

      {/* Distant smoke - reduced */}
      <group>
        <mesh geometry={smokeGeometry} material={smokeMaterial} position={[-20, 15, -30]} scale={[6, 6, 6]} />
        <mesh geometry={smokeGeometry} material={smokeMaterial} position={[0, 18, -35]} scale={[8, 8, 8]} />
      </group>

      {/* Atmospheric haze */}
      <mesh
        geometry={hazeGeometry}
        material={hazeMaterial}
        position={[0, 0.01, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      />
    </group>
  );
}