import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import * as THREE from 'three';
import { SubwayEnvironment } from './SubwayEnvironment';
import { ProtagonistAvatar } from './ProtagonistAvatar';
import { ShadowEntity } from './ShadowEntity';
import { CinematicCamera } from './CinematicCamera';
import { StoryHUD } from './StoryHUD';

// "last-train-at-3am" — 22 s vertical story short (1080x1920, 30 fps, 660
// frames). Shot 1 (0-75): Dutch hook as the LED flips to 03:00 AM. Shot 2
// (75-155): low-angle aisle while red tunnel lights streak past. Shot 3
// (155-255): face close-up as crimson eyes appear outside the window. Shot 4
// (255-345): the three knocks + whip-pan as the entity breaches. Shot 5
// (345-470): sprint down the aisle, vaulting the suitcase. Shot 6 (470-550):
// doors burst open at the neon void station, leap, slam. Shot 7 (550-660):
// slow-motion turn toward the clock ticking 02:59 -> 03:00.
//
// Determinism: every transform derives from useCurrentFrame() via the shared
// timeline.ts helpers; the soundtrack is a pre-synthesized WAV in public/.
// Exposure: ACES filmic tone mapping, balanced ambient light, deep-indigo
// shadows — no white gradients or flashes anywhere in this composition.

export const LastTrainAt3AM: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  return (
    <AbsoluteFill style={{ backgroundColor: '#090d1a' }}>
      {/* Deterministic synthesized soundtrack (scripts/generate-subway-audio.mjs) */}
      <Audio src={staticFile('audio/subway-3am-mix.wav')} />

      <ThreeCanvas
        width={width}
        height={height}
        camera={{ position: [1.2, 1.9, -1.2], fov: 50 }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 0.95,
        }}
        dpr={1}
      >
        <SubwayEnvironment frame={frame} />
        <ProtagonistAvatar frame={frame} />
        <ShadowEntity frame={frame} />
        <CinematicCamera />
      </ThreeCanvas>

      <StoryHUD frame={frame} />
    </AbsoluteFill>
  );
};
