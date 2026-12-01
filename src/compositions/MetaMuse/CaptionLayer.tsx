import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { CAPTIONS, type CaptionLine } from './captions';
import { FPS } from './timeline';

const ACTIVE_COLOR = '#F2A65A';
const BASE_COLOR = '#F7F2EA';

const findLine = (t: number): CaptionLine | null => {
  let current: CaptionLine | null = null;
  for (const line of CAPTIONS) {
    if (t + 0.02 >= line.start) {
      current = line;
    } else {
      break;
    }
  }
  return current;
};

/**
 * Centered, word-by-word captions. Every word is its own <span> and the container uses an
 * 18px column gap, so a highlighted word can never visually merge with its neighbours.
 */
export const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const line = findLine(t);

  if (!line) {
    return null;
  }

  // Stop highlighting once the line has been fully spoken, so the last word does not
  // stay orange for the whole pause that follows it.
  const lastWordEnd = line.words[line.words.length - 1].e;
  const activeIndex =
    t > lastWordEnd + 0.12
      ? -1
      : line.words.reduce(
          (acc, word, index) => (t >= word.s - 0.04 ? index : acc),
          -1,
        );

  const opacity = interpolate(
    t,
    [line.start, line.start + 0.14],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );

  return (
    <AbsoluteFill
      style={{
        justifyContent: 'flex-end',
        alignItems: 'center',
        paddingBottom: 206,
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          columnGap: '18px',
          rowGap: '8px',
          padding: '0 44px',
          width: '100%',
          opacity,
        }}
      >
        {line.words.map((word, index) => {
          const isActive = index === activeIndex;
          const isSpoken = t >= word.e;

          return (
            <span
              key={`${index}-${word.w}`}
              style={{
                display: 'inline-block',
                fontFamily:
                  '"Inter", "Segoe UI", "Helvetica Neue", system-ui, -apple-system, sans-serif',
                fontSize: 52,
                fontWeight: isActive ? 700 : 600,
                lineHeight: 1.22,
                letterSpacing: '-0.01em',
                color: isActive ? ACTIVE_COLOR : BASE_COLOR,
                opacity: isActive || isSpoken ? 1 : 0.62,
                transform: isActive ? 'translateY(-2px) scale(1.03)' : 'none',
                transformOrigin: 'center center',
                textShadow:
                  '0 2px 10px rgba(0,0,0,0.92), 0 0 3px rgba(0,0,0,0.95)',
                whiteSpace: 'pre',
              }}
            >
              {word.w}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
