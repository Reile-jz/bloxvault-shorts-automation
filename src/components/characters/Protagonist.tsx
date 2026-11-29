import React, { useMemo, useRef, useEffect } from 'react';
import { useCurrentFrame, useVideoConfig, interpolate, spring } from 'remotion';
import * as THREE from 'three';

const bodyRef = useRef<THREE.Mesh>(null);

interface ProtagonistProps {
  frame: number;
  shot1Progress: number;
  shot2Progress: number;
  shot3Progress: number;
  shot4Progress: number;
  shot5Progress: number;
  overallProgress: number;
}

export function Protagonist({ 
  frame, 
  shot1Progress, 
  shot2Progress, 
  shot3Progress, 
  shot4Progress, 
  shot5Progress, 
  overallProgress 
}: ProtagonistProps) {
  const rootRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Mesh>(null);
  const rightArmRef = useRef<THREE.Mesh>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const leftEyeRef = useRef<THREE.Mesh>(null);
  const rightEyeRef = useRef<THREE.Mesh>(null);
  const mouthRef = useRef<THREE.Mesh>(null);
  const leftHandRef = useRef<THREE.Mesh>(null);
  const rightHandRef = useRef<THREE.Mesh>(null);
  const rightFootRef = useRef<THREE.Mesh>(null);

  // Colors
  const SHIRT_COLOR = 0x263447;
  const TROUSERS_COLOR = 0x343B45;
  const HEAD_COLOR = 0xE8E8E8;
  const SKIN_COLOR = 0xE8E8E8;
  const EYE_COLOR = 0x1A1A1A;
  const MOUTH_COLOR = 0x1A1A1A;
  const LIMB_COLOR = 0x2A2A2A;

  // UseCurrentFrame from Remotion for deterministic frame access
  const currentFrame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  // SHOT 1: Waking up (0-4s, frames 0-119)
  // Protagonist wakes up, stretches, sits up

  // SHOT 2: Something is wrong (4-8s, frames 120-239)
  // Protagonist stands, notices something, walks to window

  // SHOT 3: The discovery (8-12s, frames 240-359)
  // Protagonist pulls curtain, sees zombies, freezes

  // SHOT 4: Zombie notices him (12-17s, frames 360-509)
  // Protagonist freezes, eyes widen, mouth opens, steps back

  // SHOT 5: The threat (17-20s, frames 510-599)
  // Protagonist recoils, zombie strikes window

  // Position interpolation - computed deterministically from current frame
  const posX = interpolate(currentFrame, [0, 120], [-1, -1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }); // Stays near bed
  const posX2 = interpolate(currentFrame, [120, 240], [-1, -0.5], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }); // Walks to window
  const posX3 = interpolate(currentFrame, [240, 360], [-0.5, -0.3], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }); // At window
  const posX4 = interpolate(currentFrame, [360, 510], [-0.3, -0.8], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }); // Steps back
  const posX5 = interpolate(currentFrame, [510, 600], [-0.8, -0.8], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }); // Recoils

  const posZ = 0;

  // Head rotation - looking at window
  const headTurnY = interpolate(currentFrame, [120, 240], [0, Math.PI / 3], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const headTurnY2 = interpolate(currentFrame, [240, 360], [Math.PI / 3, Math.PI / 3], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const headTurnY3 = interpolate(currentFrame, [360, 510], [Math.PI / 3, Math.PI / 3], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const headTurnY4 = interpolate(currentFrame, [510, 600], [Math.PI / 3, Math.PI / 3], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  // Body lean
  const bodyLeanX = interpolate(currentFrame, [120, 240], [0, -0.1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const bodyLeanX2 = interpolate(currentFrame, [240, 360], [-0.1, -0.15], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const bodyLeanX3 = interpolate(currentFrame, [360, 510], [-0.15, -0.25], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const bodyLeanX4 = interpolate(currentFrame, [510, 600], [-0.25, -0.35], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  // Eye animation
  const eyeOpenAmount = interpolate(currentFrame, [0, 30], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }); // Waking up
  const eyeOpenAmount2 = interpolate(currentFrame, [120, 150], [1, 1.2], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }); // Curious
  const eyeOpenAmount3 = interpolate(currentFrame, [240, 300], [1, 1.5], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }); // Shocked
  const eyeOpenAmount4 = interpolate(currentFrame, [360, 420], [1.5, 1.8], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }); // Frightened
  const eyeOpenAmount5 = interpolate(currentFrame, [510, 570], [1.8, 2.0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }); // Recoiling

  // Mouth animation
  const mouthOpenAmount = interpolate(currentFrame, [0, 30], [0, 0.1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }); // Yawning
  const mouthOpenAmount2 = interpolate(currentFrame, [240, 300], [0.1, 0.4], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }); // Shocked
  const mouthOpenAmount3 = interpolate(currentFrame, [360, 420], [0.4, 0.7], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }); // Frightened
  const mouthOpenAmount4 = interpolate(currentFrame, [510, 570], [0.7, 0.9], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }); // Recoiling

  // Arm animation - stretching
  const leftArmRaise = interpolate(currentFrame, [0, 30], [0, Math.PI / 2], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const rightArmRaise = interpolate(currentFrame, [0, 30], [0, Math.PI / 2], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  // Arm animation - reaching for curtain
  const leftArmReach = interpolate(currentFrame, [240, 300], [0, Math.PI / 1.5], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  // Walking cycle - frame-based but deterministic
  const walkCycle = currentFrame * 0.05;
  const leftLegSwing = Math.sin(walkCycle) * 0.5;
  const rightLegSwing = Math.sin(walkCycle + Math.PI) * 0.5;
  const leftArmSwing = Math.sin(walkCycle + Math.PI) * 0.3;
  const rightArmSwing = Math.sin(walkCycle) * 0.3;

  // Walking active during shot 2
  const walkActive = interpolate(currentFrame, [120, 240], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  // Recoil animation
  const recoilAmount = interpolate(currentFrame, [510, 570], [0, 0.5], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  // Deterministic ref updates based on current frame
  useEffect(() => {
    if (rootRef.current) {
      // Position
      if (currentFrame < 120) {
        rootRef.current.position.x = posX;
      } else if (currentFrame < 240) {
        rootRef.current.position.x = posX2;
      } else if (currentFrame < 360) {
        rootRef.current.position.x = posX3;
      } else if (currentFrame < 510) {
        rootRef.current.position.x = posX4;
      } else {
        rootRef.current.position.x = posX5;
      }
      rootRef.current.position.z = posZ;
      rootRef.current.rotation.x = 0;
    }

    // Head rotation
    if (headRef.current) {
      if (currentFrame < 120) {
        headRef.current.rotation.y = 0;
      } else if (currentFrame < 240) {
        headRef.current.rotation.y = headTurnY;
      } else if (currentFrame < 360) {
        headRef.current.rotation.y = headTurnY2;
      } else if (currentFrame < 510) {
        headRef.current.rotation.y = headTurnY3;
      } else {
        headRef.current.rotation.y = headTurnY4;
      }
    }

    // Eye animation
    const currentEyeOpen = currentFrame < 120 ? eyeOpenAmount : 
                           currentFrame < 240 ? eyeOpenAmount2 :
                           currentFrame < 360 ? eyeOpenAmount3 :
                           currentFrame < 510 ? eyeOpenAmount4 : eyeOpenAmount5;
    
    if (leftEyeRef.current) {
      leftEyeRef.current.scale.y = Math.max(0.1, currentEyeOpen);
    }
    if (rightEyeRef.current) {
      rightEyeRef.current.scale.y = Math.max(0.1, currentEyeOpen);
    }

    // Mouth animation
    const currentMouthOpen = currentFrame < 120 ? mouthOpenAmount :
                              currentFrame < 240 ? 0 :
                              currentFrame < 360 ? mouthOpenAmount2 :
                              currentFrame < 510 ? mouthOpenAmount3 : mouthOpenAmount4;
    
    if (mouthRef.current) {
      mouthRef.current.scale.y = Math.max(0.05, 1 - currentMouthOpen);
    }

    // Body lean
    if (rootRef.current) {
      if (currentFrame < 120) {
        rootRef.current.rotation.x = 0;
      } else if (currentFrame < 240) {
        rootRef.current.rotation.x = bodyLeanX;
      } else if (currentFrame < 360) {
        rootRef.current.rotation.x = bodyLeanX2;
      } else if (currentFrame < 510) {
        rootRef.current.rotation.x = bodyLeanX3;
      } else {
        rootRef.current.rotation.x = bodyLeanX4;
      }
    }

    // Arm animations
    if (leftArmRef.current) {
      if (currentFrame < 30) {
        leftArmRef.current.rotation.x = -leftArmRaise;
        leftArmRef.current.rotation.z = 0.2;
      } else if (currentFrame < 120) {
        leftArmRef.current.rotation.x = -leftArmRaise * (1 - (currentFrame - 30) / 90);
        leftArmRef.current.rotation.z = 0.2 * (1 - (currentFrame - 30) / 90);
      } else if (currentFrame < 240) {
        leftArmRef.current.rotation.x = leftArmSwing * walkActive;
        leftArmRef.current.rotation.z = 0;
      } else if (currentFrame < 300) {
        leftArmRef.current.rotation.x = -leftArmReach;
        leftArmRef.current.rotation.z = -0.3;
      } else if (currentFrame < 360) {
        leftArmRef.current.rotation.x = -leftArmReach * (1 - (currentFrame - 300) / 60);
        leftArmRef.current.rotation.z = -0.3 * (1 - (currentFrame - 300) / 60);
      } else {
        leftArmRef.current.rotation.x = -recoilAmount * 0.5;
        leftArmRef.current.rotation.z = 0;
      }
    }

    if (rightArmRef.current) {
      if (currentFrame < 30) {
        rightArmRef.current.rotation.x = -rightArmRaise;
        rightArmRef.current.rotation.z = -0.2;
      } else if (currentFrame < 120) {
        rightArmRef.current.rotation.x = -rightArmRaise * (1 - (currentFrame - 30) / 90);
        rightArmRef.current.rotation.z = -0.2 * (1 - (currentFrame - 30) / 90);
      } else if (currentFrame < 240) {
        rightArmRef.current.rotation.x = rightArmSwing * walkActive;
        rightArmRef.current.rotation.z = 0;
      } else {
        rightArmRef.current.rotation.x = -recoilAmount * 0.5;
        rightArmRef.current.rotation.z = 0;
      }
    }

    // Leg walking animation
    if (leftLegRef.current && rightLegRef.current && currentFrame >= 120 && currentFrame < 240) {
      leftLegRef.current.rotation.x = leftLegSwing * walkActive;
      rightLegRef.current.rotation.x = rightLegSwing * walkActive;
    } else if (leftLegRef.current && rightLegRef.current) {
      leftLegRef.current.rotation.x = 0;
      rightLegRef.current.rotation.x = 0;
    }

    // Recoil
    if (rootRef.current && currentFrame >= 510) {
      rootRef.current.position.x -= recoilAmount * 0.3;
      rootRef.current.position.z -= recoilAmount * 0.2;
      rootRef.current.rotation.x -= recoilAmount * 0.2;
    }
  }, [currentFrame]);

  // Materials - useMemo with stable dependencies
  const shirtMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: SHIRT_COLOR,
    roughness: 0.6,
    metalness: 0.1,
  }), []);

  const trousersMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: TROUSERS_COLOR,
    roughness: 0.7,
    metalness: 0.05,
  }), []);

  const headMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: HEAD_COLOR,
    roughness: 0.4,
    metalness: 0.1,
  }), []);

  const limbMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: LIMB_COLOR,
    roughness: 0.5,
    metalness: 0.1,
  }), []);

  const eyeMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: EYE_COLOR,
    roughness: 0.1,
    metalness: 0.8,
  }), []);

  const mouthMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: MOUTH_COLOR,
    roughness: 0.3,
    metalness: 0.1,
  }), []);

  // Geometries - useMemo with stable dependencies
  const headGeometry = useMemo(() => new THREE.SphereGeometry(0.18, 16, 16), []);
  const bodyGeometry = useMemo(() => new THREE.CapsuleGeometry(0.15, 0.5, 8, 16), []);
  const armGeometry = useMemo(() => new THREE.CapsuleGeometry(0.05, 0.4, 8, 16), []);
  const legGeometry = useMemo(() => new THREE.CapsuleGeometry(0.06, 0.5, 8, 16), []);
  const handGeometry = useMemo(() => new THREE.SphereGeometry(0.05, 8, 8), []);
  const footGeometry = useMemo(() => new THREE.CapsuleGeometry(0.07, 0.15, 8, 16), []);
  const eyeGeometry = useMemo(() => new THREE.SphereGeometry(0.035, 8, 8), []);
  const mouthGeometry = useMemo(() => new THREE.BoxGeometry(0.06, 0.02, 0.01), []);

  return (
    <group ref={rootRef} position={[0, 1.2, 0]}>
      {/* Torso */}
      <mesh ref={bodyRef} castShadow receiveShadow position={[0, 0, 0]}>
        <meshStandardMaterial color={SHIRT_COLOR} roughness={0.6} metalness={0.1} />
        <capsuleGeometry args={[0.15, 0.5, 8, 16]} />
      </mesh>

      {/* Head */}
      <group ref={headRef} position={[0, 0.7, 0]}>
        <mesh castShadow receiveShadow>
          <sphereGeometry args={[0.18, 16, 16]} />
          <meshStandardMaterial color="#E8E8E8" roughness={0.4} metalness={0.1} />
        </mesh>

        {/* Left Eye */}
        <mesh ref={leftEyeRef} castShadow position={[-0.045, 0.02, 0.16]}>
          <sphereGeometry args={[0.035, 8, 8]} />
          <meshStandardMaterial color="#1A1A1A" roughness={0.1} metalness={0.8} />
        </mesh>

        {/* Right Eye */}
        <mesh ref={rightEyeRef} castShadow position={[0.045, 0.02, 0.16]}>
          <sphereGeometry args={[0.035, 8, 8]} />
          <meshStandardMaterial color="#1A1A1A" roughness={0.1} metalness={0.8} />
        </mesh>

        {/* Mouth */}
        <mesh ref={mouthRef} castShadow position={[0, -0.04, 0.16]}>
          <boxGeometry args={[0.06, 0.02, 0.01]} />
          <meshStandardMaterial color="#1A1A1A" roughness={0.3} metalness={0.1} />
        </mesh>
      </group>

      {/* Left Arm */}
      <group position={[-0.25, 0.25, 0]}>
        <mesh ref={leftArmRef} castShadow receiveShadow>
          <meshStandardMaterial color="#2A2A2A" roughness={0.5} metalness={0.1} />
          <capsuleGeometry args={[0.05, 0.4, 8, 16]} />
        </mesh>
        {/* Hand */}
        <mesh ref={leftHandRef} castShadow position={[0, -0.25, 0]}>
          <sphereGeometry args={[0.05, 8, 8]} />
          <meshStandardMaterial color="#2A2A2A" roughness={0.5} metalness={0.1} />
        </mesh>
      </group>

      {/* Right Arm */}
      <group position={[0.25, 0.25, 0]}>
        <mesh ref={rightArmRef} castShadow receiveShadow>
          <meshStandardMaterial color="#2A2A2A" roughness={0.5} metalness={0.1} />
          <capsuleGeometry args={[0.05, 0.4, 8, 16]} />
        </mesh>
        {/* Hand */}
        <mesh ref={rightHandRef} castShadow position={[0, -0.25, 0]}>
          <sphereGeometry args={[0.05, 8, 8]} />
          <meshStandardMaterial color="#2A2A2A" roughness={0.5} metalness={0.1} />
        </mesh>
      </group>

      {/* Left Leg */}
      <group position={[-0.1, -0.5, 0]}>
        <mesh ref={leftLegRef} castShadow receiveShadow>
          <meshStandardMaterial color="#343B45" roughness={0.7} metalness={0.05} />
          <capsuleGeometry args={[0.06, 0.5, 8, 16]} />
        </mesh>
        {/* Foot */}
        <mesh ref={leftFootRef} castShadow receiveShadow position={[0, -0.3, 0.05]}>
          <meshStandardMaterial color="#1A1A1A" roughness={0.7} metalness={0.1} />
          <capsuleGeometry args={[0.07, 0.15, 8, 16]} />
        </mesh>
      </group>

      {/* Right Leg */}
      <group position={[0.1, -0.5, 0]}>
        <mesh ref={rightLegRef} castShadow receiveShadow>
          <meshStandardMaterial color="#343B45" roughness={0.7} metalness={0.05} />
          <capsuleGeometry args={[0.06, 0.5, 8, 16]} />
        </mesh>
        {/* Foot */}
        <mesh ref={rightFootRef} castShadow receiveShadow position={[0, -0.3, 0.05]}>
          <meshStandardMaterial color="#1A1A1A" roughness={0.7} metalness={0.1} />
          <capsuleGeometry args={[0.07, 0.15, 8, 16]} />
        </mesh>
      </group>
    </group>
  );
}