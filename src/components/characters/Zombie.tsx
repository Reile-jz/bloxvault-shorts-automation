import React from 'react';
import { useCurrentFrame, interpolate } from 'remotion';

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
  shot4Progress,
  shot5Progress,
  overallProgress
}: ZombieProps) {
  const zombies = [
    { id: 0, isPrimary: true, startPos: [-2, 0, 8] as const, walkSpeed: 0.008 },
    { id: 1, isPrimary: false, startPos: [3, 0, 12] as const, walkSpeed: 0.006 },
    { id: 2, isPrimary: false, startPos: [-5, 0, 15] as const, walkSpeed: 0.005 },
  ];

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

function ZombieInstance({ zombie, overallProgress }: {
  zombie: { id: number; isPrimary: boolean; startPos: readonly [number, number, number]; walkSpeed: number },
  frame: number,
  shot4Progress: number,
  shot5Progress: number,
  overallProgress: number
}) {
  // Deterministic frame source. All transforms are pure functions of the frame
  // and are applied as declarative JSX props (frame-exact on the first pass).
  const currentFrame = useCurrentFrame();

  const isPrimary = zombie.isPrimary;

  // Walking cycle - pure function of the frame (deterministic)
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
    // Deterministic wander: pure functions of the current frame
    posX = zombie.startPos[0] + Math.sin(currentFrame * 0.05) * 0.5;
    posZ = zombie.startPos[2] + Math.cos(currentFrame * 0.05) * 0.5;
  }

  const headTurnY = isPrimary && overallProgress > 360/600 && overallProgress < 510/600
    ? interpolate((overallProgress - 360/600) / (150/600), [0.4, 0.6], [0, -Math.PI / 2], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
    : 0;

  const walkActive = overallProgress < 510/600 ? 1 : 0;

  // Zombie eye glow - declarative material intensity
  const eyeGlowIntensity = isPrimary && overallProgress > 450/600 && overallProgress < 510/600 ? 2.0 : 0.5;

  return (
    <group position={[posX, 0, posZ]}>
      <group position={[0, 2.2, 0]} rotation={[0, headTurnY, 0]}>
        <mesh castShadow receiveShadow>
          <sphereGeometry args={[0.18, 16, 16]} />
          <meshStandardMaterial color="#91A99A" roughness={0.8} metalness={0.1} />
        </mesh>

        <mesh position={[-0.045, 0.02, 0.16]} castShadow>
          <sphereGeometry args={[0.035, 8, 8]} />
          <meshStandardMaterial color="#8F2525" roughness={0.1} metalness={0.8} emissive="#8F2525" emissiveIntensity={eyeGlowIntensity} />
        </mesh>
        <mesh position={[0.045, 0.02, 0.16]} castShadow>
          <sphereGeometry args={[0.035, 8, 8]} />
          <meshStandardMaterial color="#8F2525" roughness={0.1} metalness={0.8} emissive="#8F2525" emissiveIntensity={eyeGlowIntensity} />
        </mesh>
      </group>

      <mesh castShadow receiveShadow position={[0, 1.2, 0]}>
        <meshStandardMaterial color="#4A4A4A" roughness={0.9} metalness={0.05} />
        <capsuleGeometry args={[0.15, 0.5, 8, 16]} />
      </mesh>

      <group position={[-0.25, 1.4, 0]}>
        <mesh castShadow receiveShadow rotation={[leftArmSwing * walkActive, 0, 0]}>
          <meshStandardMaterial color="#4A4A4A" roughness={0.9} metalness={0.05} />
          <capsuleGeometry args={[0.05, 0.4, 8, 16]} />
        </mesh>
      </group>
      <group position={[0.25, 1.4, 0]}>
        <mesh castShadow receiveShadow rotation={[rightArmSwing * walkActive, 0, 0]}>
          <meshStandardMaterial color="#4A4A4A" roughness={0.9} metalness={0.05} />
          <capsuleGeometry args={[0.05, 0.4, 8, 16]} />
        </mesh>
      </group>

      <group position={[-0.1, 0.5, 0]}>
        <mesh castShadow receiveShadow rotation={[leftLegSwing * walkActive, 0, 0]}>
          <meshStandardMaterial color="#343B45" roughness={0.7} metalness={0.05} />
          <capsuleGeometry args={[0.06, 0.5, 8, 16]} />
        </mesh>
      </group>
      <group position={[0.1, 0.5, 0]}>
        <mesh castShadow receiveShadow rotation={[rightLegSwing * walkActive, 0, 0]}>
          <meshStandardMaterial color="#343B45" roughness={0.7} metalness={0.05} />
          <capsuleGeometry args={[0.06, 0.5, 8, 16]} />
        </mesh>
      </group>
    </group>
  );
}
