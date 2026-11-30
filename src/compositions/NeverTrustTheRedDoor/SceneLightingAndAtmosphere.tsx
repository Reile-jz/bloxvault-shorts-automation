import React from 'react';

// High-contrast, bright lighting so NOTHING ever crushes to black, even under
// software rendering on GitHub Actions. The deep-indigo background + fog match
// the HUD palette; a warm pulsing point light sells the lava river below.
export function SceneLightingAndAtmosphere({ frame }: { frame: number }) {
  const lavaPulse = 0.9 + 0.35 * Math.sin(frame * 0.09);

  return (
    <>
      <color attach="background" args={['#1a103c']} />
      <fog attach="fog" args={['#1a103c', 18, 65]} />

      <hemisphereLight args={['#a5b4fc', '#312e81', 1.4]} />
      {/* Soft indigo fill so shadowed faces stay readable */}
      <ambientLight intensity={0.38} color="#c7d2fe" />

      {/* Strong warm key light */}
      <directionalLight
        position={[12, 24, 15]}
        intensity={2.2}
        color="#fff7ed"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-30}
        shadow-camera-right={30}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
      />

      {/* Cyan/magenta rim from behind-left */}
      <directionalLight position={[-12, 10, -10]} intensity={1.2} color="#38bdf8" />

      {/* Warm uplight rising off the plasma river */}
      <pointLight
        position={[0, -5.5, 14]}
        intensity={60 * lavaPulse}
        distance={34}
        color="#f97316"
      />
    </>
  );
}
