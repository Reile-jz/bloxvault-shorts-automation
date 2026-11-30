import { interpolate } from 'remotion';

// Deterministic storyboard/timeline for "last-train-at-3am".
// Pure functions of the frame only (30 fps, 660 frames = 22.0 s).
// Camera cuts, entity paths, protagonist animation and captions all derive
// from this module so every system stays locked in sync.

export const CLAMP = {
  extrapolateLeft: 'clamp',
  extrapolateRight: 'clamp',
} as const;

export const TOTAL_FRAMES = 660;

// --- Shot boundaries ---
export const SHOT1_END = 75; // hook (Dutch MCU)
export const SHOT2_END = 155; // low-angle aisle
export const SHOT3_END = 255; // face close-up + eyes outside
export const SHOT4_END = 345; // knocks + whip-pan
export const SHOT5_END = 470; // chase
export const SHOT6_END = 550; // escape onto platform

// --- Key events ---
export const LED_FLIP_FRAME = 15;
export const KNOCK_FRAMES = [260, 285, 310] as const;
export const EYES_APPEAR_FRAME = 195;
export const SPRINT_START = 345;
export const SPRINT_END = 485;
export const VAULT_START = 438;
export const VAULT_END = 462;
export const LEAP_START = 505;
export const LEAP_END = 525;
export const DOORS_OPEN_FRAME = 470;
export const DOORS_SLAM_FRAME = 540;
export const TURN_START = 545;
export const TURN_END = 615;
export const CLOCK_FLIP_FRAME = 630;

// --- Train geometry (car spans z -13.5 .. +13.5, floor y = 0) ---
export const CAR_HALF = 13.5;
export const REAR_DOOR_Z = -13.5;
export const WINDOW_X = 2.2;
export const SUITCASE_Z = 5.5;
export const EXIT_Z = 9.3; // side-door opening (z 8.4..10.2)
export const PLATFORM_X = 4.6; // where the protagonist lands

// --- Protagonist pose (pure function of frame) ---
export interface AvatarPose {
  x: number;
  y: number;
  z: number;
  rotY: number;
}

export function getAvatarPose(frame: number): AvatarPose {
  // Standing mid-car, facing the rear (toward the door the entity uses).
  if (frame < SPRINT_START - 5) {
    return { x: 0.1, y: 0, z: -4, rotY: Math.PI };
  }
  // Snap turn to face up the aisle (+z).
  if (frame < SPRINT_START) {
    const rotY = interpolate(frame, [340, 350], [Math.PI, 0], CLAMP);
    return { x: 0.1, y: 0, z: -4, rotY };
  }
  // Sprint: z -4 -> 4.7 before the suitcase vault.
  if (frame < VAULT_START) {
    const p = (frame - SPRINT_START) / (VAULT_START - SPRINT_START);
    return { x: 0.1, y: 0, z: -4 + p * 8.7, rotY: 0 };
  }
  // Vault over the suitcase (z crosses 5.5), y >= 0 arc.
  if (frame < VAULT_END) {
    const p = (frame - VAULT_START) / (VAULT_END - VAULT_START);
    return {
      x: 0.1,
      y: 0.95 * Math.sin(Math.PI * p),
      z: 4.7 + p * 1.7,
      rotY: 0,
    };
  }
  // Sprint to the exit doors and brake.
  if (frame < LEAP_START) {
    const p = (frame - VAULT_END) / (LEAP_START - VAULT_END);
    return { x: 0.1, y: 0, z: 6.4 + p * 2.9, rotY: 0 };
  }
  // Leap sideways through the open doors onto the platform.
  if (frame < LEAP_END) {
    const p = (frame - LEAP_START) / (LEAP_END - LEAP_START);
    return {
      x: 0.1 + p * (PLATFORM_X - 0.1),
      y: 1.0 * Math.sin(Math.PI * p),
      z: EXIT_Z,
      rotY: interpolate(frame, [LEAP_START, LEAP_END], [0, Math.PI / 2], CLAMP),
    };
  }
  // On the platform: dramatic slow-motion look back at the train, then
  // turning toward the station clock before it flips to 03:00.
  const lookBack = interpolate(frame, [TURN_START, TURN_END], [Math.PI / 2, -Math.PI / 2], CLAMP);
  const toClock = interpolate(frame, [625, 645], [-Math.PI / 2, 1.42], CLAMP);
  return {
    x: PLATFORM_X,
    y: 0,
    z: EXIT_Z,
    rotY: frame < 625 ? lookBack : toClock,
  };
}

// --- Shadow entity path ---
export interface EntityPose {
  x: number;
  y: number;
  z: number;
  inside: boolean; // has phased through the rear door into the car
}

export function getEntityPose(frame: number): EntityPose {
  if (frame < 310) {
    // Gliding alongside the train, pressed at the protagonist's window.
    const x = interpolate(frame, [EYES_APPEAR_FRAME, 260, 310], [-3.9, -3.05, -3.0], CLAMP);
    const z = interpolate(frame, [EYES_APPEAR_FRAME, 260, 310], [-6.6, -5.6, -5.4], CLAMP);
    return { x, y: 0, z, inside: false };
  }
  if (frame < SPRINT_START) {
    // Slide to the rear door and phase through into the car.
    const x = interpolate(frame, [310, 325, 345], [-3.0, -0.5, 0.15], CLAMP);
    const z = interpolate(frame, [310, 325, 345], [-5.4, -12.6, -11.8], CLAMP);
    return { x, y: 0, z, inside: frame >= 332 };
  }
  if (frame < DOORS_SLAM_FRAME) {
    // Chasing just behind the sprinting protagonist, with lunge pulses.
    const az = getAvatarPose(frame).z;
    const pulse = 0.5 * Math.exp(-((frame - VAULT_START) ** 2) / 60);
    return { x: 0.05, y: 0, z: Math.min(az - 4.6, 8.9) - pulse, inside: true };
  }
  // Sealed inside the car behind the slammed doors, pounding.
  const thud1 = 0.45 * Math.exp(-((frame - 562) ** 2) / 24);
  const thud2 = 0.45 * Math.exp(-((frame - 594) ** 2) / 24);
  const thud3 = 0.45 * Math.exp(-((frame - 626) ** 2) / 24);
  return { x: 0.05, y: 0, z: 8.35 + thud1 + thud2 + thud3, inside: true };
}

export function getEntityVisible(frame: number): boolean {
  return frame >= EYES_APPEAR_FRAME - 24; // body silhouette just before the eyes
}

// --- Caption beat windows (must match the storyboard exactly) ---
export interface CaptionDef {
  start: number;
  end: number;
  accent: string;
  text: string;
  trailingIcon?: boolean;
}

export const CAPTIONS: CaptionDef[] = [
  {
    start: 5,
    end: 72,
    accent: '#facc15',
    text: 'IF THE TRAIN CLOCK HITS 3:00 AM, DO NOT LOOK OUTSIDE.',
  },
  { start: 78, end: 150, accent: '#facc15', text: 'RULE 1: KEEP YOUR EYES ON THE FLOOR.' },
  { start: 158, end: 250, accent: '#facc15', text: 'RULE 2: NEVER ANSWER WHEN IT KNOCKS.' },
  {
    start: 258,
    end: 340,
    accent: '#ef4444',
    text: "THREE KNOCKS... IT KNOWS YOU'RE AWAKE.",
  },
  { start: 348, end: 465, accent: '#ef4444', text: 'RUN BEFORE THE DOORS SEAL SHUT!' },
  { start: 475, end: 555, accent: '#facc15', text: 'MADE IT OUT... OR DID YOU?' },
  {
    start: 562,
    end: 658,
    accent: '#ef4444',
    text: "WOULD YOU SURVIVE? COMMENT '3AM'",
    trailingIcon: true,
  },
];
