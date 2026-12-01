import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import { MUSIC, NARRATION } from './assets';
import { Captions } from './CaptionLayer';
import {
  FPS,
  HEIGHT,
  SCENES,
  SPEECH_INTERVALS,
  TOTAL_FRAMES,
  WIDTH,
  type Scene,
} from './timeline';

/**
 * Audio plan (from the mix decision):
 *  - music enters under the first word and sits at ~0.11,
 *  - ducks to ~0.055 while anyone is speaking so the read stays intelligible,
 *  - 1.2 s fade-in from silence, 2.5 s fade-out to silence at the end.
 *
 * The gain is computed multiplicatively (base fade x duck factor). An earlier
 * single-curve version pushed a duck key at frame 0, which overwrote the fade-in
 * key and made the bed start at full level — this structure cannot do that.
 */
const MUSIC_LEVEL = 0.11;
const MUSIC_DUCK_RATIO = 0.5; // 0.11 * 0.5 = 0.055
const MUSIC_FADE_IN_FRAMES = 36; // 1.2 s @ 30 fps
const MUSIC_FADE_OUT_FRAMES = 75; // 2.5 s @ 30 fps

const VIDEO_FADE_IN_FRAMES = 8;
const VIDEO_FADE_OUT_FRAMES = 60;

type Key = readonly [frame: number, value: number];

/** Linear interpolation over an ordered key list, clamped at both ends. */
const evalCurve = (keys: Key[], frame: number): number => {
  if (frame <= keys[0][0]) {
    return keys[0][1];
  }
  const last = keys[keys.length - 1];
  if (frame >= last[0]) {
    return last[1];
  }
  for (let i = 1; i < keys.length; i++) {
    const [f1, v1] = keys[i];
    if (frame <= f1) {
      const [f0, v0] = keys[i - 1];
      const t = f1 === f0 ? 1 : (frame - f0) / (f1 - f0);
      return v0 + (v1 - v0) * t;
    }
  }
  return last[1];
};

/** Sorts and de-duplicates keys so the frame axis is strictly increasing. */
const normalizeKeys = (raw: Key[]): Key[] => {
  const sorted = [...raw].sort((a, b) => a[0] - b[0]);
  const out: Key[] = [];
  for (const [frame, value] of sorted) {
    const prev = out[out.length - 1];
    if (prev && frame <= prev[0]) {
      out[out.length - 1] = [prev[0], value];
    } else {
      out.push([frame, value]);
    }
  }
  return out;
};

/** 1 outside speech, MUSIC_DUCK_RATIO inside, with short ramps at each edge. */
const DUCK_KEYS = normalizeKeys(
  SPEECH_INTERVALS.flatMap(([start, end]): Key[] => {
    const startFrame = Math.round(start * FPS);
    const endFrame = Math.round(end * FPS);
    return [
      [Math.max(0, startFrame - 6), 1],
      [startFrame + 5, MUSIC_DUCK_RATIO],
      [Math.max(startFrame + 6, endFrame - 4), MUSIC_DUCK_RATIO],
      [endFrame + 10, 1],
    ];
  }),
);

const FADE_KEYS = normalizeKeys([
  [0, 0],
  [MUSIC_FADE_IN_FRAMES, 1],
  [TOTAL_FRAMES - MUSIC_FADE_OUT_FRAMES, 1],
  [TOTAL_FRAMES, 0],
]);

const SceneLayer: React.FC<{ scene: Scene }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const lastFrame = Math.max(1, scene.durationInFrames - 1);

  const scale = interpolate(frame, [0, lastFrame], [scene.zoomFrom, scene.zoomTo], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const style: React.CSSProperties = {
    position: 'absolute',
    top: 0,
    left: 0,
    width: WIDTH,
    height: HEIGHT,
    objectFit: 'cover',
    transform: `scale(${scale})`,
    transformOrigin: 'center center',
    filter: 'contrast(1.03) saturate(1.04)',
  };

  if (scene.kind === 'still') {
    return <Img src={staticFile(scene.src)} style={style} />;
  }

  return (
    <OffthreadVideo
      src={staticFile(scene.src)}
      trimBefore={Math.round(scene.trimBeforeSeconds * FPS)}
      playbackRate={scene.playbackRate}
      muted
      style={style}
    />
  );
};

export const MetaMuse: React.FC = () => {
  const frame = useCurrentFrame();

  const musicVolume =
    MUSIC_LEVEL * evalCurve(FADE_KEYS, frame) * evalCurve(DUCK_KEYS, frame);

  const videoFadeIn = interpolate(frame, [0, VIDEO_FADE_IN_FRAMES], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const videoFadeOut = interpolate(
    frame,
    [TOTAL_FRAMES - VIDEO_FADE_OUT_FRAMES, TOTAL_FRAMES - 1],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );

  return (
    <AbsoluteFill style={{ backgroundColor: '#000000' }}>
      {SCENES.map((scene) => (
        <Sequence
          key={scene.id}
          from={scene.from}
          durationInFrames={scene.durationInFrames}
          name={scene.id}
        >
          <SceneLayer scene={scene} />
        </Sequence>
      ))}

      {/* Vignette keeps attention centred and hides the screen-edge artefacts in the source. */}
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(ellipse at 50% 42%, rgba(0,0,0,0) 36%, rgba(0,0,0,0.26) 72%, rgba(0,0,0,0.64) 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* Legibility scrim behind the captions. */}
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(to top, rgba(0,0,0,0.84) 0%, rgba(0,0,0,0.44) 16%, rgba(0,0,0,0.06) 36%, rgba(0,0,0,0) 50%)',
          pointerEvents: 'none',
        }}
      />

      <Captions />

      <Audio src={staticFile(NARRATION)} volume={1} />
      <Audio src={staticFile(MUSIC)} volume={musicVolume} />

      <AbsoluteFill
        style={{
          backgroundColor: '#000000',
          opacity: Math.max(videoFadeIn, videoFadeOut),
          pointerEvents: 'none',
        }}
      />
    </AbsoluteFill>
  );
};
