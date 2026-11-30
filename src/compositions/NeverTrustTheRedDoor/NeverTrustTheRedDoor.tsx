import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { SceneLightingAndAtmosphere } from './SceneLightingAndAtmosphere';
import { ObbyWorld } from './ObbyWorld';
import { BlockyAvatar } from './BlockyAvatar';
import { ShadowEntity } from './ShadowEntity';
import { DynamicCamera } from './DynamicCamera';
import { OverlayHUD } from './OverlayHUD';

// "never-trust-the-red-door" — 20 s vertical story short (1080x1920, 30 fps).
// Beat 1 (0-90): stone/neon corridor, the RED DOOR slams at frame 30.
// Beat 2 (90-300): sprint across floating obby tiles that flash red and drop.
// Beat 3 (300-510): shadow entity emerges, jump-pad launch across the gap.
// Beat 4 (510-600): freeze-frame cliffhanger with flash + CTA.
//
// Determinism: every transform derives from useCurrentFrame() via the shared
// timeline.ts helpers; the soundtrack is a pre-synthesized WAV in public/.

export const NeverTrustTheRedDoor: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  return (
    <AbsoluteFill style={{ backgroundColor: '#1a103c' }}>
      {/* Deterministic synthesized soundtrack (scripts/generate-red-door-audio.mjs) */}
      <Audio src={staticFile('audio/red-door-mix.wav')} />

      <ThreeCanvas
        width={width}
        height={height}
        camera={{ position: [0, 2.1, 15.5], fov: 46 }}
        gl={{ antialias: true }}
        dpr={1}
        shadows
      >
        <SceneLightingAndAtmosphere frame={frame} />
        <ObbyWorld frame={frame} />
        <BlockyAvatar frame={frame} />
        <ShadowEntity frame={frame} />
        <DynamicCamera frame={frame} />
      </ThreeCanvas>

      <OverlayHUD frame={frame} />
    </AbsoluteFill>
  );
};
