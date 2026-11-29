import React from 'react';
import { interpolate } from 'remotion';

interface LightingProps {
  frame: number;
  shot1Progress: number;
  shot2Progress: number;
  shot3Progress: number;
  shot4Progress: number;
  shot5Progress: number;
}

export function Lighting({ 
  frame, 
  shot1Progress, 
  shot2Progress, 
  shot3Progress, 
  shot4Progress, 
  shot5Progress 
}: LightingProps) {
  // Bedroom lighting - warm neutral morning light (4500-5000K)
  const bedroomAmbientIntensity = interpolate(frame, [0, 600], [0.4, 0.4], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const bedroomSunIntensity = interpolate(frame, [0, 600], [1.2, 1.0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const bedroomFillIntensity = 0.3;

  // Exterior lighting - cool, overcast, desaturated blue-gray
  const exteriorAmbientIntensity = interpolate(frame, [240, 600], [0.25, 0.2], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const exteriorSunIntensity = interpolate(frame, [240, 600], [0.6, 0.4], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  // Flower/Window glow - activates in shot 3-5
  const windowGlowIntensity = interpolate(frame, [240, 510], [0, 2.5], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  // Zombie eye glow
  const zombieEyeIntensity = 0.5;

  return (
    <>
      {/* Global ambient */}
      <ambientLight color="#3A3A3A" intensity={0.25} />

      {/* Bedroom key light - warm morning sun */}
      <directionalLight
        position={[8, 12, 6]}
        color="#FFF5E0"
        intensity={bedroomSunIntensity}
        castShadow
        shadow-mapSize-width={512}
        shadow-mapSize-height={512}
        shadow-camera-near={0.1}
        shadow-camera-far={30}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
      />

      {/* Bedroom fill light - cool ambient */}
      <directionalLight
        position={[-6, 8, -4]}
        color="#A0B0C0"
        intensity={bedroomFillIntensity}
      />

      {/* Rim light for character separation */}
      <directionalLight
        position={[-4, 6, -6]}
        color="#FFFFFF"
        intensity={0.4}
      />

      {/* Removed secondary 1024² shadow-casting light for GT 650M 1GB VRAM optimization */}

      {/* Window glow - cyan/violet from outside */}
      <pointLight
        position={[0, 2.5, -4.8]}
        color="#00FFFF"
        intensity={windowGlowIntensity}
        distance={12}
        decay={2}
      />

      {/* Secondary window glow - violet */}
      <pointLight
        position={[0, 2.5, -4.8]}
        color="#8844FF"
        intensity={windowGlowIntensity * 0.4}
        distance={18}
        decay={2}
      />

      {/* Exterior ambient - cool overcast */}
      <ambientLight color="#2A2E3A" intensity={exteriorAmbientIntensity} />

      {/* Exterior sun - cool daylight (no shadows for VRAM optimization) */}
      <directionalLight
        position={[10, 15, 8]}
        color="#B0C0D0"
        intensity={exteriorSunIntensity}
      />

      {/* Exterior fill - cool blue-gray */}
      <directionalLight
        position={[-8, 8, -6]}
        color="#4A5A7A"
        intensity={0.25}
      />

      {/* Rim light for exterior characters */}
      <directionalLight
        position={[-5, 10, -10]}
        color="#88CCEE"
        intensity={0.3}
      />

      {/* Zombie eye glow point lights - reduced to 3 zombies */}
      <pointLight
        position={[-2, 2.2, 8]}
        color="#8F2525"
        intensity={zombieEyeIntensity}
        distance={8}
        decay={2}
      />
      <pointLight
        position={[3, 2.2, 12]}
        color="#8F2525"
        intensity={zombieEyeIntensity * 0.8}
        distance={8}
        decay={2}
      />
      <pointLight
        position={[-5, 2.2, 15]}
        color="#8F2525"
        intensity={zombieEyeIntensity * 0.6}
        distance={8}
        decay={2}
      />

      {/* Primary zombie enhanced eye glow when noticing */}
      <pointLight
        position={[-2, 2.2, 8]}
        color="#8F2525"
        intensity={2.0}
        distance={10}
        decay={2}
      />

      {/* Fog re-enabled for cloud render - atmospheric depth */
      <fog attach="fog" args={['#2A2E3A', 5, 40]} />
      {/* Fog disabled for GT 650M 1GB VRAM optimization */}
    </>
  );
}