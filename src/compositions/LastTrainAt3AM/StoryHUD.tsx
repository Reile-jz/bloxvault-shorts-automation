import React from 'react';
import { AbsoluteFill, interpolate, spring, useVideoConfig } from 'remotion';
import { CAPTIONS } from './timeline';

// 2D Remotion HUD layered over the ThreeCanvas: BLOXVAULT // EP. 02 badge,
// dark cinematic letterbox (dark gradients ONLY — never white), and punchy
// word-by-word pop captions with a single CTA (the final caption line itself,
// ending in an inline SVG down-arrow — no emoji, headless-font safe).

interface StoryHUDProps {
  frame: number;
}

const CAPTION_FONT = '"Arial Black", Impact, "Montserrat", "Segoe UI", sans-serif';
const MONO_FONT = '"Cascadia Code", Consolas, Menlo, monospace';

export function StoryHUD({ frame }: StoryHUDProps) {
  const { fps } = useVideoConfig();

  const recOn = frame % 24 < 15;

  // The one caption visible at this frame (ranges never overlap).
  const caption = CAPTIONS.find((c) => frame >= c.start && frame <= c.end);

  // Letterbox strength: fades in over the first 6 frames, holds at 0.35.
  const letterbox = interpolate(frame, [0, 6], [0, 0.35], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {/* Dark cinematic letterbox vignette (top + bottom, dark only) */}
      <AbsoluteFill
        style={{
          background: `linear-gradient(to bottom, rgba(4,6,14,${letterbox}) 0%, rgba(4,6,14,0) 14%, rgba(4,6,14,0) 78%, rgba(4,6,14,${letterbox}) 100%)`,
        }}
      />
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(6,9,20,0) 55%, rgba(6,9,20,0.42) 100%)',
        }}
      />

      {/* Top badge: BLOXVAULT // EP. 02 + REC indicator */}
      <div
        style={{
          position: 'absolute',
          top: 150,
          left: 64,
          display: 'flex',
          alignItems: 'center',
          gap: 18,
          backgroundColor: 'rgba(9,13,26,0.78)',
          border: '1px solid rgba(94,211,255,0.35)',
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
            color: '#5ed3ff',
          }}
        >
          BLOXVAULT // EP. 02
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

      {/* Word-by-word pop captions (center-bottom safe zone, 14px word gap) */}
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
            gap: '14px',
          }}
        >
          {caption.text.split(' ').map((word, i, words) => {
            const span = (caption.end - caption.start) / words.length;
            const wordStart = caption.start + Math.round(i * span);
            const isActive = frame >= wordStart && frame < wordStart + span;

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
                  fontSize: 70,
                  lineHeight: 1.05,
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
          {/* Final CTA: inline SVG down-arrow as the trailing "word" */}
          {caption.trailingIcon ? (
            <span
              key={`${caption.start}-icon`}
              style={{
                display: 'inline-block',
                transform: `translateY(${Math.sin(frame * 0.18) * 8}px)`,
                filter: 'drop-shadow(0 0 14px rgba(250, 204, 21, 0.85))',
                opacity: interpolate(frame, [caption.start + 40, caption.start + 55], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                }),
              }}
            >
              <svg width="64" height="64" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 3v14m0 0l-6-6m6 6l6-6"
                  stroke="#facc15"
                  strokeWidth="3.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path d="M4 21h16" stroke="#facc15" strokeWidth="3.4" strokeLinecap="round" />
              </svg>
            </span>
          ) : null}
        </div>
      ) : null}
    </AbsoluteFill>
  );
}
