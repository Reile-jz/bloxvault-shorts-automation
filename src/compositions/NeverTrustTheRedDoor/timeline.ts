import { Easing, interpolate } from 'remotion';

// Deterministic timeline for "never-trust-the-red-door".
// Every value here is a pure function of the frame number (30 fps, 600 frames):
// no state, no Math.random, no Date.now, no effects. The 3D world, the camera,
// and the shadow entity all derive from these helpers so they stay in sync.

export const CLAMP = {
  extrapolateLeft: 'clamp',
  extrapolateRight: 'clamp',
} as const;

export const TOTAL_FRAMES = 600;

// --- Beat boundaries (frames) ---
export const DOOR_SLAM_FRAME = 30;
export const SPRINT_START = 90;
export const TENSION_START = 300;
export const JUMP_START = 390;
export const JUMP_END = 480;
export const FREEZE_FRAME = 510;

// --- Stone corridor (Beat 1) ---
// 7 slabs from z = 1.0 to z = 10.6. They crumble from the door side toward the
// avatar between frames 110 and 242, forcing the sprint.
export const SLAB_COUNT = 7;
export const slabZ = (k: number): number => 1.0 + k * 1.6;
export const slabDropFrame = (k: number): number => 110 + k * 22;
export const SLAB_FLASH_LEAD = 12;
export const SLAB_DROP_DEPTH = 14;

// --- Obby tiles (Beats 2-3) ---
// 9 slots from z = 12.4 to z = 25.2 (1.6 apart).
// Slot 3 is the jump pad, slot 4 is the gap, slot 5 is the landing tile.
export const TILE_START_Z = 12.4;
export const TILE_SPACING = 1.6;
export const TILE_COUNT = 9;
export const PAD_TILE = 3;
export const GAP_TILE = 4;
export const LANDING_TILE = 5;
export const FINAL_TILE = 8;

export const tileZ = (i: number): number => TILE_START_Z + i * TILE_SPACING;
export const TILE_FLASH_LEAD = 12;
export const TILE_DROP_DEPTH = 14;

// Frame at which each tile flashes red and drops (null = it never drops).
// Slots 3 (pad) and 4 (gap) are rendered by their own components.
export const TILE_DROPS: Record<number, number> = {
  0: 259,
  1: 287,
  2: 328,
  3: 415, // the jump pad falls right after the launch
  6: 500,
  7: 512,
};

export const PAD_Z = tileZ(PAD_TILE); // 17.2
export const PORTAL_Z = 26.5;

export const TILE_COLORS = ['#38bdf8', '#a855f7', '#f97316', '#22c55e'] as const;

// --- Avatar path (pure function of frame) ---
export function getAvatarZ(frame: number): number {
  if (frame < SPRINT_START) {
    // Walk toward the Red Door: z 8.5 -> 3
    return 8.5 - (5.5 / SPRINT_START) * frame;
  }
  if (frame < TENSION_START) {
    // Sprint across corridor + first tiles: z 3 -> 15.1
    const p = (frame - SPRINT_START) / (TENSION_START - SPRINT_START);
    return 3 + p * 12.1;
  }
  if (frame < JUMP_START) {
    // Approach the jump pad: z 15.1 -> 17.2
    const p = (frame - TENSION_START) / (JUMP_START - TENSION_START);
    return 15.1 + p * 2.1;
  }
  if (frame < JUMP_END) {
    // Airborne over the gap: z 17.2 -> 20.4
    const p = (frame - JUMP_START) / (JUMP_END - JUMP_START);
    return 17.2 + p * 3.2;
  }
  if (frame < FREEZE_FRAME) {
    // Sprint to the cliffhanger mark: z 20.4 -> 24.0
    const p = (frame - JUMP_END) / (FREEZE_FRAME - JUMP_END);
    return 20.4 + p * 3.6;
  }
  // Freeze-frame hold just short of the portal
  return 24.0;
}

export const JUMP_PEAK = 5.2;

export function getAvatarY(frame: number): number {
  if (frame < JUMP_START || frame >= JUMP_END) {
    return 0; // feet exactly on the tile tops (y = 0 is the floor plane)
  }
  const p = (frame - JUMP_START) / (JUMP_END - JUMP_START);
  return JUMP_PEAK * Math.sin(Math.PI * p);
}

// Face -z (toward the door) during the approach, then turn to face +z.
export function getAvatarFacing(frame: number): number {
  return interpolate(frame, [88, 108], [Math.PI, 0], CLAMP);
}

// --- Red Door ---
// Open (swung toward the corridor) until frame 20, slams shut at 30 with a
// tiny deterministic bounce.
export function getDoorAngle(frame: number): number {
  return interpolate(frame, [0, 20, 26, 30, 34], [-1.15, -1.15, 0.05, -0.02, 0], CLAMP);
}

// --- Shadow Entity ---
export function getShadowZ(frame: number): number {
  const az = getAvatarZ(frame);
  if (frame < JUMP_START) {
    return az - 4.6;
  }
  if (frame < JUMP_END) {
    // Lurks over the collapsing mid-section while the avatar is airborne
    return 12.6 + 2.2 * ((frame - JUMP_START) / (JUMP_END - JUMP_START));
  }
  if (frame < FREEZE_FRAME) {
    return az - 4.6;
  }
  // Lunge at the freeze-frame, then a slow menacing creep
  const lunge = interpolate(
    frame,
    [FREEZE_FRAME, FREEZE_FRAME + 8],
    [az - 4.6, 22.4],
    { ...CLAMP, easing: Easing.out(Easing.cubic) },
  );
  return lunge - Math.max(0, frame - (FREEZE_FRAME + 8)) * 0.01;
}

export function getShadowEmerge(frame: number): number {
  return interpolate(frame, [TENSION_START, TENSION_START + 30], [0, 1], CLAMP);
}
