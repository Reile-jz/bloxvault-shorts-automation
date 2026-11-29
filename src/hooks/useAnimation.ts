import { useCurrentFrame, useVideoConfig, interpolate, spring } from 'remotion';

export function useAnimationFrame() {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  return {
    frame,
    fps,
    durationInFrames,
    progress: frame / durationInFrames,
    time: frame / fps,
  };
}

export function useInterpolate(
  input: number,
  inputRange: [number, number],
  outputRange: [number, number],
  options?: { extrapolateLeft?: 'clamp' | 'extend' | 'identity'; extrapolateRight?: 'clamp' | 'extend' | 'identity' }
) {
  return interpolate(input, inputRange, outputRange, options);
}

export function useSpring(
  frame: number,
  fps: number,
  config: { stiffness: number; damping: number }
) {
  return spring({ frame, fps, config });
}