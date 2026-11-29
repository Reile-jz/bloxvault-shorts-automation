import React from 'react';
import { interpolate } from 'remotion';

interface LightingProps {
  frame: number;
  shot1Progress: number;
  shot2Progress: number;
  shot3Progress: number;
}

export function Lighting({ frame, shot1Progress, shot2Progress, shot3Progress }: LightingProps) {
  // Key light - warm sunlight from above
  const keyIntensity = interpolate(frame, [0, 360], [1.2, 1.0]);
  const keyAngle = Math.PI / 4;

  // Fill light - cool ambient
  const fillIntensity = 0.4;

  // Rim light for robot
  const rimIntensity = 0.6;

  // Flower glow light (animated in shot 2-3)
  const flowerGlowIntensity = interpolate(frame, [120, 280], [0.3, 3.0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <>
      {/* Ambient */}
      <ambientLight color="#2a2f3a" intensity={0.3} />

      {/* Main key light - sun */}
      <directionalLight
        position={[10, 15, 8]}
        color="#ffeedd"
        intensity={keyIntensity}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={0.1}
        shadow-camera-far={50}
        shadow-camera-left={-15}
        shadow-camera-right={15}
        shadow-camera-top={15}
        shadow-camera-bottom={-15}
        shadow-bias={-0.0001}
        shadow-normalBias={0.02}
      />

      {/* Fill light - cool blue from opposite side */}
      <directionalLight
        position={[-8, 8, -6]}
        color="#4a5a7a"
        intensity={fillIntensity}
      />

      {/* Rim light for character separation */}
      <directionalLight
        position={[-5, 10, -10]}
        color="#ffffff"
        intensity={rimIntensity}
      />

      {/* Flower glow point light - cyan/violet */}
      <pointLight
        position={[-1, 0.8, 1.5]}
        color="#00ffff"
        intensity={flowerGlowIntensity}
        distance={8}
        decay={2}
      />

      {/* Secondary flower glow - violet */}
      <pointLight
        position={[-1, 0.8, 1.5]}
        color="#8844ff"
        intensity={flowerGlowIntensity * 0.5}
        distance={12}
        decay={2}
      />
    </>
  );
}