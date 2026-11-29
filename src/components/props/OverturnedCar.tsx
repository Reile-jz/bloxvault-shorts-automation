import React, { useMemo } from 'react';
import * as THREE from 'three';

interface OverturnedCarProps {
  position: [number, number, number];
}

export function OverturnedCar({ position }: OverturnedCarProps) {
  const carBodyGeometry = useMemo(() => new THREE.BoxGeometry(1.8, 0.8, 4), []);
  const carBodyMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#1A1A1A',
    roughness: 0.8,
    metalness: 0.3,
  }), []);

  const carWindowGeometry = useMemo(() => new THREE.BoxGeometry(1.6, 0.5, 3.5), []);
  const carWindowMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#0A0A1A',
    roughness: 0.1,
    metalness: 0.9,
    transparent: true,
    opacity: 0.3,
  }), []);

  const wheelGeometry = useMemo(() => new THREE.CylinderGeometry(0.35, 0.35, 0.2, 16), []);
  const wheelMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#0A0A0A',
    roughness: 0.8,
    metalness: 0.2,
  }), []);

  const debrisGeometry = useMemo(() => new THREE.DodecahedronGeometry(1, 0), []);
  const debrisMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#3A3A3A',
    roughness: 0.9,
    metalness: 0.1,
  }), []);

  return (
    <group position={position} rotation={[0, 0, Math.PI / 2.5]}>
      {/* Car body - overturned */}
      <mesh geometry={carBodyGeometry} material={carBodyMaterial} castShadow receiveShadow position={[0, 0.4, 0]} />
      
      {/* Windows */}
      <mesh geometry={new THREE.BoxGeometry(1.6, 0.5, 3.5)} material={carWindowMaterial} position={[0, 0.7, 0]} />

      {/* Wheels - now pointing up/out */}
      <mesh geometry={wheelGeometry} material={wheelMaterial} castShadow receiveShadow position={[-1.1, 0.2, 1.5]} rotation={[Math.PI / 2, 0, 0]} />
      <mesh geometry={wheelGeometry} material={wheelMaterial} castShadow receiveShadow position={[1.1, 0.2, 1.5]} rotation={[Math.PI / 2, 0, 0]} />
      <mesh geometry={wheelGeometry} material={wheelMaterial} castShadow receiveShadow position={[-1.1, 0.2, -1.5]} rotation={[Math.PI / 2, 0, 0]} />
      <mesh geometry={wheelGeometry} material={wheelMaterial} castShadow receiveShadow position={[1.1, 0.2, -1.5]} rotation={[Math.PI / 2, 0, 0]} />

      {/* Debris around car */}
      <mesh geometry={new THREE.DodecahedronGeometry(0.5, 0)} material={new THREE.MeshStandardMaterial({ color: '#3A3A3A', roughness: 0.9, metalness: 0.1 })} castShadow receiveShadow position={[-2.5, 0.25, 3]} rotation={[0.5, 0.3, 0.2]} scale={[0.5, 0.5, 0.5]} />
      <mesh geometry={new THREE.DodecahedronGeometry(0.5, 0)} material={new THREE.MeshStandardMaterial({ color: '#3A3A3A', roughness: 0.9, metalness: 0.1 })} castShadow receiveShadow position={[2.5, 0.25, 3]} rotation={[0.2, 0.5, 0.7]} scale={[0.8, 0.8, 0.8]} />
      <mesh geometry={new THREE.DodecahedronGeometry(0.5, 0)} material={new THREE.MeshStandardMaterial({ color: '#3A3A3A', roughness: 0.9, metalness: 0.1 })} castShadow receiveShadow position={[-2.5, 0.25, -3]} rotation={[0.3, 0.1, 0.4]} scale={[0.6, 0.6, 0.6]} />
      <mesh geometry={new THREE.DodecahedronGeometry(0.5, 0)} material={new THREE.MeshStandardMaterial({ color: '#3A3A3A', roughness: 0.9, metalness: 0.1 })} castShadow receiveShadow position={[2.5, 0.25, -3]} rotation={[0.7, 0.2, 0.1]} scale={[0.7, 0.7, 0.7]} />
    </group>
  );
}