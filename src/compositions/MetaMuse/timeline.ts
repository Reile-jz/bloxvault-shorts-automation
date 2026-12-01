// META MUSE — edit decision list.
//
// Source clips are 24 fps; the composition is 30 fps. Every trim below is expressed in
// SOURCE SECONDS and converted with `trimBefore = round(seconds * FPS)`, because Remotion's
// `trimBefore` is measured in composition frames (docs: trimBefore=60 at 30fps trims 2s).
// `playbackRate` is derived as (sourceRangeSeconds * FPS) / timelineFrames so that no clip
// overruns its own stream and every scene consumes exactly the frames allotted to it.
//
// Timeline is 1300 frames @ 30 fps = 43.333s against a 42.16s narration.

import {
  STILL_HESITATION,
  VIDEO_AGENT_BLOCKED,
  VIDEO_HESITATION,
  VIDEO_PHONE_DENIED,
  VIDEO_SHOPPING,
  VIDEO_WORKSTATION,
} from './assets';

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const TOTAL_FRAMES = 1300;

export type Scene = {
  id: string;
  kind: 'video' | 'still';
  from: number;
  durationInFrames: number;
  src: string;
  /** Seconds into the source clip where this shot begins. */
  trimBeforeSeconds: number;
  /** 1 = real time. Derived so the shot never runs past the source. */
  playbackRate: number;
  zoomFrom: number;
  zoomTo: number;
  note: string;
};

export const SCENES: Scene[] = [
  {
    id: '01-hook',
    kind: 'video',
    from: 0,
    durationInFrames: 129, // 4.300s
    src: VIDEO_SHOPPING,
    trimBeforeSeconds: 0.3,
    playbackRate: 1.0, // 0.30 → 4.60s
    zoomFrom: 1.03,
    zoomTo: 1.07,
    note: 'Phone in hand, AI shopping app. Opens on the agent, not on a logo.',
  },
  {
    id: '02-blocked',
    kind: 'video',
    from: 129,
    durationInFrames: 73, // 2.433s
    src: VIDEO_AGENT_BLOCKED,
    trimBeforeSeconds: 2.1,
    playbackRate: 1.0, // 2.10 → 4.53s, "Access Refused" overlay lands on entry
    zoomFrom: 1.06,
    zoomTo: 1.1,
    note: 'Literal refusal on the storefront. Short, hard, no dwelling.',
  },
  {
    id: '03-browse',
    kind: 'video',
    from: 202,
    durationInFrames: 114, // 3.800s
    src: VIDEO_SHOPPING,
    trimBeforeSeconds: 6.2,
    playbackRate: 1.0, // 6.20 → 10.00s, the physical store
    zoomFrom: 1.02,
    zoomTo: 1.06,
    note: 'Real retail floor — the world the agent is acting inside.',
  },
  {
    id: '04-compare',
    kind: 'video',
    from: 316,
    durationInFrames: 110, // 3.667s
    src: VIDEO_HESITATION,
    trimBeforeSeconds: 0.2,
    playbackRate: 1.0, // 0.20 → 3.87s, side-by-side comparison + Buy Now
    zoomFrom: 1.04,
    zoomTo: 1.08,
    note: 'Tablet comparison view: the human approves, the agent decides.',
  },
  {
    id: '05-denied',
    kind: 'video',
    from: 426,
    durationInFrames: 282, // 9.400s
    src: VIDEO_PHONE_DENIED,
    trimBeforeSeconds: 0.2,
    playbackRate: 1.0, // 0.20 → 9.60s; denial at source 7.5s ≈ timeline 22.7s
    zoomFrom: 1.0,
    zoomTo: 1.05,
    note: 'One unbroken take: purchase confirming, then Access Denied with red spill.',
  },
  {
    id: '06-twist',
    kind: 'video',
    from: 708,
    durationInFrames: 51, // 1.700s
    src: VIDEO_WORKSTATION,
    trimBeforeSeconds: 0.2,
    playbackRate: 1.0, // 0.20 → 1.90s
    zoomFrom: 1.05,
    zoomTo: 1.07,
    note: 'Hard cut to the dusk workstation: the reveal that this is a build, not a ban.',
  },
  {
    id: '07-building',
    kind: 'video',
    from: 759,
    durationInFrames: 240, // 8.000s
    src: VIDEO_WORKSTATION,
    trimBeforeSeconds: 1.9,
    playbackRate: 1.0, // 1.90 → 9.90s, order summary then rack focus to the hand
    zoomFrom: 1.02,
    zoomTo: 1.07,
    note: 'Terminal, order summary, then focus pulls to a human hand on the mouse.',
  },
  {
    id: '08-hesitate',
    kind: 'video',
    from: 999,
    durationInFrames: 177, // 5.900s
    src: VIDEO_HESITATION,
    trimBeforeSeconds: 6.1667,
    playbackRate: 0.6328, // 6.1667 → 9.900s at 0.63x, ends exactly on the last frame
    zoomFrom: 1.02,
    zoomTo: 1.09,
    note: 'Deliberate slow motion on the hovering hand. The question is asked here.',
  },
  {
    id: '09-final-hold',
    kind: 'still',
    from: 1176,
    durationInFrames: 124, // 4.133s
    src: STILL_HESITATION,
    trimBeforeSeconds: 0,
    playbackRate: 1.0,
    zoomFrom: 1.06,
    zoomTo: 1.16,
    note: 'Held final frame of the same shot, slow push, fade to black on the last line.',
  },
];

// Narration is one continuous read; these are its speech intervals (seconds), used only to
// duck the music bed. Derived from the verified word-level transcript.
export const SPEECH_INTERVALS: ReadonlyArray<readonly [number, number]> = [
  [0.0, 3.28],
  [4.34, 5.84],
  [6.8, 13.7],
  [15.18, 16.8],
  [17.86, 23.1],
  [24.14, 24.98],
  [26.0, 32.84],
  [33.84, 38.9],
  [39.68, 41.52],
];
