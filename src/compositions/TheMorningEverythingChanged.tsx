import React from 'react';
import { Composition, useCurrentFrame, useVideoConfig, interpolate, spring } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { Scene } from '../three/scenes/Scene';
import * as THREE from 'three';
import { useRef } from 'react';

export const TheMorningEverythingChanged: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames, fps, width, height } = useVideoConfig();

  // Shot timing (30 FPS, 20 seconds = 600 frames)
  // Shot 1: 0-4s (0-119 frames) - Waking up
  // Shot 2: 4-8s (120-239 frames) - Something is wrong
  // Shot 3: 8-12s (240-359 frames) - The discovery
  // Shot 4: 12-17s (360-509 frames) - The zombie notices him
  // Shot 5: 17-20s (510-599 frames) - The threat

  const shot1Progress = interpolate(frame, [0, 120], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const shot2Progress = interpolate(frame, [120, 240], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const shot3Progress = interpolate(frame, [240, 360], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const shot4Progress = interpolate(frame, [360, 510], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const shot5Progress = interpolate(frame, [510, 600], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  // Overall progress for continuous animations
  const overallProgress = frame / durationInFrames;

  // Safe zone boundaries for 1080x1920 vertical video (Shorts/TikTok):
  // - Clear of top 15% (288px), bottom 20% (384px), right 15% (162px)
  // - Safe center rectangle: x in [width*0.15, width*0.85], y in [height*0.15, height*0.80]
  // - Vital character framing and bold story captions must stay inside this safe area
  // - Visual overlay guides above; captions should be placed within the safe area

  return (
    <ThreeCanvas
      width={width}
      height={height}
      camera={{ position: [0, 0, 0], fov: 45 }}
      antialias
      dpr={[1, 2]}
      shadows
    >
      <Scene
        frame={frame}
        shot1Progress={shot1Progress}
        shot2Progress={shot2Progress}
        shot3Progress={shot3Progress}
        shot4Progress={shot4Progress}
        shot5Progress={shot5Progress}
        overallProgress={overallProgress}
      />

      {/* Safe-zone HUD: vital elements must remain inside the safe rectangle
          defined by top=height*0.15, bottom=height*0.80, left=width*0.15, right=width*0.85.
          This guards against Top/Bottom/Right UI overlays in Shorts/TikTok platforms.
          Caption text and primary character posing should be framed within this region.
       */}
    </ThreeCanvas>
  );
};

export const makeMorningEverythingChangedComposition = () => {
  return Composition({
    id: 'the-morning-everything-changed',
    component: TheMorningEverythingChanged,
    durationInFrames: 600,
    fps: 30,
    width: 1080,
    height: 1920,
  });
};