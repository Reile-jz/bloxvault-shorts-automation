import React from 'react';
import { AbsoluteFill, interpolate, spring, useVideoConfig } from 'remotion';
import { CLAMP, FREEZE_FRAME } from './timeline';

// 2D Remotion HUD layered over the ThreeCanvas: BLOXVAULT badge + REC dot,
// word-by-word pop captions synced to the four story beats, and the
// cliffhanger freeze effects (white impact flash, speed/vignette border,
// pulsing CTA pill) from frame 510 to the end.

interface OverlayHUDProps {
  frame: number;
}

interface CaptionDef {
  start: number;
  end: number;
  accent: string;
  text: string;
}

const CAPTIONS: CaptionDef[] = [
  { start: 5, end: 85, accent: '#facc15', text: 'NEVER OPEN THE RED DOOR AT 3:00 AM...' },
  { start: 95, end: 290, accent: '#facc15', text: 'ONCE IT CLOSES, THE FLOOR STARTS VANISHING.' },
  { start: 300, end: 475, accent: '#facc15', text: 'ONE WRONG JUMP AND IT CATCHES YOU.' },
  { start: 485, end: 598, accent: '#ef4444', text: "WOULD YOU SURVIVE? COMMENT 'RED' 👇" },
];

const CAPTION_FONT = '"Arial Black", Impact, "Montserrat", "Segoe UI", sans-serif';
const MONO_FONT = '"Cascadia Code", Consolas, Menlo, monospace';

export function OverlayHUD({ frame }: OverlayHUDProps) {
  const { fps } = useVideoConfig();

  const freeze = frame >= FREEZE_FRAME;
  const recOn = frame % 24 < 15;

  // White impact flash at the freeze-frame
  const flash = interpolate(frame, [FREEZE_FRAME, FREEZE_FRAME + 2, FREEZE_FRAME + 11], [0.95, 0.55, 0], CLAMP);

  // Freeze effects
  const vignettePulse = 0.55 + 0.25 * Math.sin(frame * 0.2);
  const redBorder = 0.28 + 0.12 * Math.sin(frame * 0.18);
  const streakSpin = frame * 0.4;

  // CTA pill
  const pillPop = spring({
    frame: frame - (FREEZE_FRAME + 8),
    fps,
    config: { damping: 12, stiffness: 200, mass: 0.7 },
  });
  const pillPulse = 1 + 0.05 * Math.sin(frame * 0.35);

  // The one caption visible at this frame (ranges never overlap)
  const caption = CAPTIONS.find((c) => frame >= c.start && frame <= c.end);

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {/* Freeze-frame white impact flash */}
      {flash > 0 ? (
        <AbsoluteFill style={{ backgroundColor: '#ffffff', opacity: flash }} />
      ) : null}

      {/* Constant cinematic vignette */}
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(10,6,30,0) 52%, rgba(10,6,30,0.55) 100%)',
        }}
      />

      {/* Cliffhanger freeze: radial speed streaks + pulsing red border */}
      {freeze ? (
        <>
          <AbsoluteFill
            style={{
              background:
                'repeating-conic-gradient(from 0deg at 50% 50%, rgba(255,255,255,0.05) 0deg 1.6deg, rgba(255,255,255,0) 1.6deg 8deg)',
              maskImage:
                'radial-gradient(ellipse at center, transparent 46%, black 92%)',
              WebkitMaskImage:
                'radial-gradient(ellipse at center, transparent 46%, black 92%)',
              opacity: vignettePulse,
              transform: `rotate(${streakSpin}deg)`,
            }}
          />
          <AbsoluteFill
            style={{
              boxShadow: `inset 0 0 220px rgba(239,68,68,${redBorder})`,
            }}
          />
        </>
      ) : null}

      {/* Top badge: BLOXVAULT // STORY #01 + REC indicator */}
      <div
        style={{
          position: 'absolute',
          top: 150,
          left: 64,
          display: 'flex',
          alignItems: 'center',
          gap: 18,
          backgroundColor: 'rgba(20,12,48,0.78)',
          border: '1px solid rgba(165,180,252,0.4)',
          borderRadius: 999,
          padding: '12px 26px',
        }}
      >
        <span
          style={{
            fontFamily: MONO_FONT,
            fontWeight: 700,
            fontSize: 26,
            letterSpacing: 4,
            color: '#a5b4fc',
          }}
        >
          BLOXVAULT // STORY #01
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span
            style={{
              width: 18,
              height: 18,
              borderRadius: 999,
              backgroundColor: '#ef4444',
              boxShadow: '0 0 14px #ef4444',
              opacity: recOn ? 1 : 0.18,
            }}
          />
          <span
            style={{
              fontFamily: MONO_FONT,
              fontWeight: 700,
              fontSize: 26,
              letterSpacing: 3,
              color: '#fca5a5',
            }}
          >
            REC
          </span>
        </span>
      </div>

      {/* Word-by-word pop captions (center-bottom safe zone) */}
      {caption ? (
        <div
          style={{
            position: 'absolute',
            left: 40,
            right: 40,
            bottom: '23%',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            alignItems: 'flex-end',
            columnGap: 16,
            rowGap: 10,
          }}
        >
          {caption.text.split(' ').map((word, i, words) => {
            const span = (caption.end - caption.start) / words.length;
            const wordStart = caption.start + Math.round(i * span);
            const wordEnd = caption.start + Math.round((i + 1) * span);
            const isActive = frame >= wordStart && frame < wordEnd;

            const pop = spring({
              frame: frame - wordStart,
              fps,
              config: { damping: 13, stiffness: 210, mass: 0.65 },
            });
            const activePop = isActive
              ? spring({
                  frame: frame - wordStart,
                  fps,
                  config: { damping: 9, stiffness: 330, mass: 0.5 },
                })
              : 0;
            const scale = 0.5 + 0.5 * pop + 0.22 * activePop;
            const opacity = Math.max(0, Math.min(1, pop * 1.6));

            return (
              <span
                key={`${caption.start}-${i}`}
                style={{
                  display: 'inline-block',
                  fontFamily: CAPTION_FONT,
                  fontWeight: 900,
                  fontSize: 72,
                  lineHeight: 1.04,
                  letterSpacing: 2,
                  textTransform: 'uppercase',
                  color: isActive ? caption.accent : '#f8fafc',
                  transform: `translateY(${(1 - pop) * 16}px) scale(${scale})`,
                  WebkitTextStroke: '3px #0b0b16',
                  paintOrder: 'stroke fill',
                  textShadow:
                    '0 6px 0 rgba(11,11,22,0.9), 0 0 34px rgba(0,0,0,0.55)',
                  opacity,
                }}
              >
                {word}
              </span>
            );
          })}
        </div>
      ) : null}

      {/* Pulsing CTA pill during the freeze */}
      {frame >= FREEZE_FRAME + 8 ? (
        <div
          style={{
            position: 'absolute',
            bottom: '12.5%',
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              transform: `scale(${Math.max(0.001, pillPop * pillPulse)})`,
              backgroundColor: '#ef4444',
              color: '#ffffff',
              fontFamily: CAPTION_FONT,
              fontWeight: 900,
              fontSize: 46,
              letterSpacing: 3,
              padding: '22px 54px',
              borderRadius: 999,
              border: '4px solid #fecaca',
              boxShadow: '0 0 60px rgba(239,68,68,0.65), 0 10px 0 rgba(11,11,22,0.85)',
              WebkitTextStroke: '1.5px #450a0a',
            }}
          >
            💬 COMMENT 'RED' 👇
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
}
