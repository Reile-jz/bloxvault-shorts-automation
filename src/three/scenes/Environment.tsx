import React, { useMemo } from 'react';
import * as THREE from 'three';

export function Environment() {
  // Ground geometry - rocky terrain
  const groundGeometry = useMemo(() => {
    const geom = new THREE.PlaneGeometry(60, 60, 120, 120);
    const positions = geom.attributes.position;
    const count = positions.count;

    for (let i = 0; i < count; i++) {
      const x = positions.getX(i);
      const y = positions.getY(i);
      // Create rocky terrain with noise
      const noise = (
        Math.sin(x * 0.5) * Math.cos(y * 0.3) * 0.4 +
        Math.sin(x * 1.2) * Math.cos(y * 0.8) * 0.15 +
        Math.sin(x * 2.5) * Math.cos(y * 1.5) * 0.05
      );
      positions.setZ(i, noise);
    }
    geom.computeVertexNormals();
    return geom;
  }, []);

  // Ground material - dark rocky
  const groundMaterial = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: '#1e2228',
      roughness: 0.95,
      metalness: 0.05,
    });
  }, []);

  // Scattered rocks
  const rockPositions = useMemo(() => [
    [-8, 0.4, -5], [12, 0.3, -8], [-15, 0.5, 6], [10, 0.2, 12],
    [-5, 0.35, 15], [18, 0.4, -2], [-12, 0.25, -12], [6, 0.3, 8],
    [-20, 0.6, -4], [15, 0.4, 10], [-3, 0.2, -10], [8, 0.35, -15],
  ], []);

  return (
    <group>
      {/* Ground */}
      <mesh
        geometry={groundGeometry}
        material={groundMaterial}
        receiveShadow
        position={[0, 0, 0]}
      />

      {/* Scattered rocks */}
      {rockPositions.map((pos, i) => {
        const scale = 0.5 + Math.random() * 0.5;
        return (
          <Rock key={i} position={pos as [number, number, number]} scale={scale} />
        );
      })}

      {/* Distant mountains/horizon */}
      <DistantMountains />

      {/* Starfield */}
      <Starfield />
    </group>
  );
}

function Rock({ position, scale }: { position: [number, number, number]; scale: number }) {
  const rockGeometry = useMemo(() => {
    const geom = new THREE.DodecahedronGeometry(1, 0);
    const positions = geom.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const offset = (Math.random() - 0.5) * 0.3;
      positions.setX(i, positions.getX(i) + offset);
      positions.setY(i, positions.getY(i) + offset);
      positions.setZ(i, positions.getZ(i) + offset);
    }
    geom.computeVertexNormals();
    return geom;
  }, []);

  const rockMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#2a2e33',
    roughness: 0.9,
    metalness: 0.1,
  }), []);

  return (
    <mesh
      geometry={rockGeometry}
      material={rockMaterial}
      position={position}
      scale={scale}
      castShadow
      receiveShadow
    />
  );
}

function DistantMountains() {
  const mountainGeometry = useMemo(() => {
    const geom = new THREE.ConeGeometry(8, 6, 6);
    return geom;
  }, []);

  const mountainMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#15181c',
    roughness: 1,
    metalness: 0,
  }), []);

  const mountainPositions = useMemo(() => [
    [-35, 3, -25], [-25, 4, -30], [-15, 3.5, -35], [20, 4, -20],
    [30, 3, -28], [40, 5, -15], [-40, 4, 10], [-30, 3.5, 25],
  ], []);

  return (
    <group>
      {mountainPositions.map((pos, i) => (
        <mesh
          key={i}
          geometry={mountainGeometry}
          material={mountainMaterial}
          position={pos as [number, number, number]}
          receiveShadow
        />
      ))}
    </group>
  );
}

function Starfield() {
  const starsGeometry = useMemo(() => {
    const geom = new THREE.BufferGeometry();
    const count = 2000;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const colors = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const radius = 50 + Math.random() * 50;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);

      sizes[i] = Math.random() * 0.5 + 0.2;

      const colorChoice = Math.random();
      if (colorChoice < 0.6) {
        colors[i * 3] = 1; colors[i * 3 + 1] = 1; colors[i * 3 + 2] = 1;
      } else if (colorChoice < 0.8) {
        colors[i * 3] = 1; colors[i * 3 + 1] = 0.9; colors[i * 3 + 2] = 0.7;
      } else {
        colors[i * 3] = 0.7; colors[i * 3 + 1] = 0.8; colors[i * 3 + 2] = 1;
      }
    }

    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geom;
  }, []);

  const starsMaterial = useMemo(() => new THREE.PointsMaterial({
    size: 1,
    vertexColors: true,
    transparent: true,
    opacity: 0.8,
    sizeAttenuation: true,
  }), []);

  return (
    <points geometry={starsGeometry} material={starsMaterial} />
  );
}