import React from 'react';
import { Composition, useCurrentFrame, useVideoConfig, interpolate, spring } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { Scene } from '../../three/scenes/Scene';

export const TheLastFlower: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames, fps, width, height } = useVideoConfig();

  // Shot timing (30 FPS, 12 seconds = 360 frames)
  // Shot 01: 0-4s (0-120 frames) - Establishing shot
  // Shot 02: 4-8s (120-240 frames) - Discovery
  // Shot 03: 8-12s (240-360 frames) - The reveal

  const shot1Progress = interpolate(frame, [0, 120], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const shot2Progress = interpolate(frame, [120, 240], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const shot3Progress = interpolate(frame, [240, 360], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  // Overall progress for continuous animations
  const overallProgress = frame / durationInFrames;

  return (
    <ThreeCanvas
      width={width}
      height={height}
      camera={{ position: [0, 0, 0], fov: 45 }}
      shadows
    >
      <Scene
        frame={frame}
        shot1Progress={shot1Progress}
        shot2Progress={shot2Progress}
        shot3Progress={shot3Progress}
        shot4Progress={0}
        shot5Progress={0}
        overallProgress={overallProgress}
      />
    </ThreeCanvas>
  );
};

export const makeLastFlowerComposition = () => {
  return Composition({
    id: 'the-last-flower',
    component: TheLastFlower,
    durationInFrames: 360,
    fps: 30,
    width: 1920,
    height: 1080,
  });
};