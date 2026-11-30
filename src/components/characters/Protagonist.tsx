import React from 'react';
import { useCurrentFrame, interpolate } from 'remotion';

interface ProtagonistProps {
  frame: number;
  shot1Progress: number;
  shot2Progress: number;
  shot3Progress: number;
  shot4Progress: number;
  shot5Progress: number;
  overallProgress: number;
}

export function Protagonist(_props: ProtagonistProps) {
  // Deterministic frame source. All transforms below are pure functions of the
  // current frame and are applied as declarative JSX props, so every frame
  // (including Frame 0) renders synchronously on the first pass in headless Chrome.
  // No refs, no useEffect, no useFrame, no Math.random.
  const currentFrame = useCurrentFrame();

  // SHOT 1: Waking up (0-4s, frames 0-119) - stretches, sits up
  // SHOT 2: Something is wrong (4-8s, frames 120-239) - stands, walks to window
  // SHOT 3: The discovery (8-12s, frames 240-359) - pulls curtain, freezes
  // SHOT 4: Zombie notices him (12-17s, frames 360-509) - eyes widen, steps back
  // SHOT 5: The threat (17-20s, frames 510-599) - recoils

  // Colors
  const SHIRT_COLOR = 0x263447;
  const TROUSERS_COLOR = 0x343B45;

  // Position interpolation per shot - computed deterministically from current frame
  const posX1 = interpolate(currentFrame, [0, 120], [-1, -1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }); // Stays near bed
  const posX2 = interpolate(currentFrame, [120, 240], [-1, -0.5], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }); // Walks to window
  const posX3 = interpolate(currentFrame, [240, 360], [-0.5, -0.3], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }); // At window
  const posX4 = interpolate(currentFrame, [360, 510], [-0.3, -0.8], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }); // Steps back
  const posX5 = interpolate(currentFrame, [510, 600], [-0.8, -0.8], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }); // Recoils

  // Head rotation - looking at window
  const headTurn1 = interpolate(currentFrame, [120, 240], [0, Math.PI / 3], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const headTurn2 = interpolate(currentFrame, [240, 360], [Math.PI / 3, Math.PI / 3], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const headTurn3 = interpolate(currentFrame, [360, 510], [Math.PI / 3, Math.PI / 3], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const headTurn4 = interpolate(currentFrame, [510, 600], [Math.PI / 3, Math.PI / 3], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  // Body lean
  const lean1 = interpolate(currentFrame, [120, 240], [0, -0.1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const lean2 = interpolate(currentFrame, [240, 360], [-0.1, -0.15], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const lean3 = interpolate(currentFrame, [360, 510], [-0.15, -0.25], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const lean4 = interpolate(currentFrame, [510, 600], [-0.25, -0.35], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  // Eye animation
  const eyeOpen1 = interpolate(currentFrame, [0, 30], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }); // Waking up
  const eyeOpen2 = interpolate(currentFrame, [120, 150], [1, 1.2], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }); // Curious
  const eyeOpen3 = interpolate(currentFrame, [240, 300], [1, 1.5], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }); // Shocked
  const eyeOpen4 = interpolate(currentFrame, [360, 420], [1.5, 1.8], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }); // Frightened
  const eyeOpen5 = interpolate(currentFrame, [510, 570], [1.8, 2.0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }); // Recoiling

  // Mouth animation
  const mouthOpen1 = interpolate(currentFrame, [0, 30], [0, 0.1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }); // Yawning
  const mouthOpen2 = interpolate(currentFrame, [240, 300], [0.1, 0.4], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }); // Shocked
  const mouthOpen3 = interpolate(currentFrame, [360, 420], [0.4, 0.7], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }); // Frightened
  const mouthOpen4 = interpolate(currentFrame, [510, 570], [0.7, 0.9], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }); // Recoiling

  // Arm animation - stretching
  const leftArmRaise = interpolate(currentFrame, [0, 30], [0, Math.PI / 2], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const rightArmRaise = interpolate(currentFrame, [0, 30], [0, Math.PI / 2], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  // Arm animation - reaching for curtain
  const leftArmReach = interpolate(currentFrame, [240, 300], [0, Math.PI / 1.5], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  // Walking cycle - pure function of the frame (deterministic)
  const walkCycle = currentFrame * 0.05;
  const leftLegSwing = Math.sin(walkCycle) * 0.5;
  const rightLegSwing = Math.sin(walkCycle + Math.PI) * 0.5;
  const leftArmSwing = Math.sin(walkCycle + Math.PI) * 0.3;
  const rightArmSwing = Math.sin(walkCycle) * 0.3;

  // Walking active during shot 2
  const walkActive = interpolate(currentFrame, [120, 240], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  // Recoil animation
  const recoilAmount = interpolate(currentFrame, [510, 570], [0, 0.5], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  // ---- Piecewise shot selectors (pure render-time computation) ----
  const rootPosX = (currentFrame < 120 ? posX1
    : currentFrame < 240 ? posX2
    : currentFrame < 360 ? posX3
    : currentFrame < 510 ? posX4
    : posX5) - (currentFrame >= 510 ? recoilAmount * 0.3 : 0);
  const rootPosZ = currentFrame >= 510 ? -recoilAmount * 0.2 : 0;
  const rootRotX = (currentFrame < 120 ? 0
    : currentFrame < 240 ? lean1
    : currentFrame < 360 ? lean2
    : currentFrame < 510 ? lean3
    : lean4) - (currentFrame >= 510 ? recoilAmount * 0.2 : 0);
  const headRotY = currentFrame < 120 ? 0
    : currentFrame < 240 ? headTurn1
    : currentFrame < 360 ? headTurn2
    : currentFrame < 510 ? headTurn3
    : headTurn4;
  const eyeOpen = currentFrame < 120 ? eyeOpen1
    : currentFrame < 240 ? eyeOpen2
    : currentFrame < 360 ? eyeOpen3
    : currentFrame < 510 ? eyeOpen4
    : eyeOpen5;
  const eyeScaleY = Math.max(0.1, eyeOpen);
  const mouthOpen = currentFrame < 120 ? mouthOpen1
    : currentFrame < 240 ? 0
    : currentFrame < 360 ? mouthOpen2
    : currentFrame < 510 ? mouthOpen3
    : mouthOpen4;
  const mouthScaleY = Math.max(0.05, 1 - mouthOpen);

  const leftArmRotX = currentFrame < 30 ? -leftArmRaise
    : currentFrame < 120 ? -leftArmRaise * (1 - (currentFrame - 30) / 90)
    : currentFrame < 240 ? leftArmSwing * walkActive
    : currentFrame < 300 ? -leftArmReach
    : currentFrame < 360 ? -leftArmReach * (1 - (currentFrame - 300) / 60)
    : -recoilAmount * 0.5;
  const leftArmRotZ = currentFrame < 30 ? 0.2
    : currentFrame < 120 ? 0.2 * (1 - (currentFrame - 30) / 90)
    : currentFrame < 240 ? 0
    : currentFrame < 300 ? -0.3
    : currentFrame < 360 ? -0.3 * (1 - (currentFrame - 300) / 60)
    : 0;
  const rightArmRotX = currentFrame < 30 ? -rightArmRaise
    : currentFrame < 120 ? -rightArmRaise * (1 - (currentFrame - 30) / 90)
    : currentFrame < 240 ? rightArmSwing * walkActive
    : -recoilAmount * 0.5;
  const rightArmRotZ = currentFrame < 30 ? -0.2
    : currentFrame < 120 ? -0.2 * (1 - (currentFrame - 30) / 90)
    : 0;
  const walking = currentFrame >= 120 && currentFrame < 240;
  const leftLegRotX = walking ? leftLegSwing * walkActive : 0;
  const rightLegRotX = walking ? rightLegSwing * walkActive : 0;

  return (
    <group position={[rootPosX, 1.2, rootPosZ]} rotation={[rootRotX, 0, 0]}>
      {/* Torso */}
      <mesh castShadow receiveShadow position={[0, 0, 0]}>
        <meshStandardMaterial color={SHIRT_COLOR} roughness={0.6} metalness={0.1} />
        <capsuleGeometry args={[0.15, 0.5, 8, 16]} />
      </mesh>

      {/* Head */}
      <group position={[0, 0.7, 0]} rotation={[0, headRotY, 0]}>
        <mesh castShadow receiveShadow>
          <sphereGeometry args={[0.18, 16, 16]} />
          <meshStandardMaterial color="#E8E8E8" roughness={0.4} metalness={0.1} />
        </mesh>

        {/* Left Eye */}
        <mesh castShadow position={[-0.045, 0.02, 0.16]} scale={[1, eyeScaleY, 1]}>
          <sphereGeometry args={[0.035, 8, 8]} />
          <meshStandardMaterial color="#1A1A1A" roughness={0.1} metalness={0.8} />
        </mesh>

        {/* Right Eye */}
        <mesh castShadow position={[0.045, 0.02, 0.16]} scale={[1, eyeScaleY, 1]}>
          <sphereGeometry args={[0.035, 8, 8]} />
          <meshStandardMaterial color="#1A1A1A" roughness={0.1} metalness={0.8} />
        </mesh>

        {/* Mouth */}
        <mesh castShadow position={[0, -0.04, 0.16]} scale={[1, mouthScaleY, 1]}>
          <boxGeometry args={[0.06, 0.02, 0.01]} />
          <meshStandardMaterial color="#1A1A1A" roughness={0.3} metalness={0.1} />
        </mesh>
      </group>

      {/* Left Arm */}
      <group position={[-0.25, 0.25, 0]}>
        <mesh castShadow receiveShadow rotation={[leftArmRotX, 0, leftArmRotZ]}>
          <meshStandardMaterial color="#2A2A2A" roughness={0.5} metalness={0.1} />
          <capsuleGeometry args={[0.05, 0.4, 8, 16]} />
        </mesh>
        {/* Hand */}
        <mesh castShadow position={[0, -0.25, 0]}>
          <sphereGeometry args={[0.05, 8, 8]} />
          <meshStandardMaterial color="#2A2A2A" roughness={0.5} metalness={0.1} />
        </mesh>
      </group>

      {/* Right Arm */}
      <group position={[0.25, 0.25, 0]}>
        <mesh castShadow receiveShadow rotation={[rightArmRotX, 0, rightArmRotZ]}>
          <meshStandardMaterial color="#2A2A2A" roughness={0.5} metalness={0.1} />
          <capsuleGeometry args={[0.05, 0.4, 8, 16]} />
        </mesh>
        {/* Hand */}
        <mesh castShadow position={[0, -0.25, 0]}>
          <sphereGeometry args={[0.05, 8, 8]} />
          <meshStandardMaterial color="#2A2A2A" roughness={0.5} metalness={0.1} />
        </mesh>
      </group>

      {/* Left Leg */}
      <group position={[-0.1, -0.5, 0]}>
        <mesh castShadow receiveShadow rotation={[leftLegRotX, 0, 0]}>
          <meshStandardMaterial color={TROUSERS_COLOR} roughness={0.7} metalness={0.05} />
          <capsuleGeometry args={[0.06, 0.5, 8, 16]} />
        </mesh>
        {/* Foot */}
        <mesh castShadow receiveShadow position={[0, -0.3, 0.05]}>
          <meshStandardMaterial color="#1A1A1A" roughness={0.7} metalness={0.1} />
          <capsuleGeometry args={[0.07, 0.15, 8, 16]} />
        </mesh>
      </group>

      {/* Right Leg */}
      <group position={[0.1, -0.5, 0]}>
        <mesh castShadow receiveShadow rotation={[rightLegRotX, 0, 0]}>
          <meshStandardMaterial color={TROUSERS_COLOR} roughness={0.7} metalness={0.05} />
          <capsuleGeometry args={[0.06, 0.5, 8, 16]} />
        </mesh>
        {/* Foot */}
        <mesh castShadow receiveShadow position={[0, -0.3, 0.05]}>
          <meshStandardMaterial color="#1A1A1A" roughness={0.7} metalness={0.1} />
          <capsuleGeometry args={[0.07, 0.15, 8, 16]} />
        </mesh>
      </group>
    </group>
  );
}
