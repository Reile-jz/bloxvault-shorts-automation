import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Easing, interpolate } from 'remotion';
import { CLAMP, FREEZE_FRAME, TENSION_START, getShadowEmerge, getShadowZ } from './timeline';

// Tall, menacing blocky shadow figure. It rises out of the lava river at
// frame 300, lurks just behind the avatar through the tension beat, and
// lunges at the freeze-frame (510) with glowing red eyes and floating aura
// cubes. Fully declarative: every value is a pure function of the frame.

interface ShadowEntityProps {
  frame: number;
}

export function ShadowEntity({ frame }: ShadowEntityProps) {
  const assets = useMemo(() => {
    const leg = new THREE.BoxGeometry(0.5, 1.5, 0.5);
    const torso = new THREE.BoxGeometry(1.35, 1.6, 0.75);
    const arm = new THREE.BoxGeometry(0.38, 1.6, 0.42);
    const head = new THREE.BoxGeometry(0.85, 0.8, 0.85);
    const eye = new THREE.BoxGeometry(0.17, 0.11, 0.06);
    const cube = new THREE.BoxGeometry(0.3, 0.3, 0.3);
    return {
      leg,
      torso,
      arm,
      head,
      eye,
      cube,
      legEdge: new THREE.EdgesGeometry(leg, 12),
      torsoEdge: new THREE.EdgesGeometry(torso, 12),
      armEdge: new THREE.EdgesGeometry(arm, 12),
      headEdge: new THREE.EdgesGeometry(head, 12),
    };
  }, []);

  const materials = useMemo(
    () => ({
      body: new THREE.MeshStandardMaterial({ color: '#09090b', roughness: 0.9, metalness: 0.05 }),
      edge: new THREE.LineBasicMaterial({ color: '#7f1d1d' }),
      cube: new THREE.MeshStandardMaterial({
        color: '#09090b',
        emissive: '#1e1b4b',
        emissiveIntensity: 0.9,
        roughness: 0.9,
      }),
    }),
    [],
  );

  // Hooks are done — safe to bail out before the emergence frame.
  if (frame < TENSION_START) {
    return null;
  }

  const emerge = getShadowEmerge(frame); // 0 -> 1 across frames 300-330
  const z = getShadowZ(frame);
  const bob = Math.sin(frame * 0.075) * 0.22;
  const y = -7 + 7 * emerge + bob;

  const lunge = interpolate(frame, [FREEZE_FRAME, FREEZE_FRAME + 8], [0, 1], {
    ...CLAMP,
    easing: Easing.out(Easing.cubic),
  });
  const scale = 0.75 + 0.25 * emerge + 0.18 * lunge;
  const eyeIntensity =
    1.2 + 2.8 * emerge + (frame >= FREEZE_FRAME ? 2.5 + Math.sin(frame * 0.5) * 0.8 : 0);
  const armReach = -lunge * 1.25 - Math.sin(frame * 0.09) * 0.06 * (1 - lunge);

  return (
    <group position={[0, y, z]} scale={scale}>
      {/* Legs */}
      <mesh geometry={assets.leg} material={materials.body} position={[-0.3, 0.75, 0]} castShadow>
        <lineSegments geometry={assets.legEdge} material={materials.edge} />
      </mesh>
      <mesh geometry={assets.leg} material={materials.body} position={[0.3, 0.75, 0]} castShadow>
        <lineSegments geometry={assets.legEdge} material={materials.edge} />
      </mesh>

      {/* Torso */}
      <mesh geometry={assets.torso} material={materials.body} position={[0, 2.3, 0]} castShadow>
        <lineSegments geometry={assets.torsoEdge} material={materials.edge} />
      </mesh>

      {/* Arms (reach forward during the lunge) */}
      <group position={[-0.9, 2.95, 0]} rotation={[armReach, 0, -0.08 * lunge]}>
        <mesh geometry={assets.arm} material={materials.body} position={[0, -0.8, 0]} castShadow>
          <lineSegments geometry={assets.armEdge} material={materials.edge} />
        </mesh>
      </group>
      <group position={[0.9, 2.95, 0]} rotation={[armReach, 0, 0.08 * lunge]}>
        <mesh geometry={assets.arm} material={materials.body} position={[0, -0.8, 0]} castShadow>
          <lineSegments geometry={assets.armEdge} material={materials.edge} />
        </mesh>
      </group>

      {/* Head + burning eyes */}
      <group position={[0, 3.5, 0]} rotation={[0.06 * lunge, 0, 0]}>
        <mesh geometry={assets.head} material={materials.body} castShadow>
          <lineSegments geometry={assets.headEdge} material={materials.edge} />
        </mesh>
        <mesh geometry={assets.eye} position={[-0.2, 0.05, 0.44]}>
          <meshStandardMaterial
            color="#ff1e1e"
            emissive="#ff1e1e"
            emissiveIntensity={eyeIntensity}
            toneMapped={false}
          />
        </mesh>
        <mesh geometry={assets.eye} position={[0.2, 0.05, 0.44]}>
          <meshStandardMaterial
            color="#ff1e1e"
            emissive="#ff1e1e"
            emissiveIntensity={eyeIntensity}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Floating dark aura cubes */}
      {Array.from({ length: 7 }, (_, i) => {
        const ang = frame * 0.045 + (i * Math.PI * 2) / 7;
        const radius = 1.45;
        const cubeY = 2.4 + Math.sin(frame * 0.06 + i * 1.3) * 0.75;
        return (
          <mesh
            key={i}
            geometry={assets.cube}
            material={materials.cube}
            position={[Math.cos(ang) * radius, cubeY, Math.sin(ang) * radius]}
            rotation={[ang, ang * 0.7, 0]}
            scale={0.6 + (i % 3) * 0.35}
            castShadow
          />
        );
      })}
    </group>
  );
}
