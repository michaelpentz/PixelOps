import { memo, useMemo } from 'react';

// Import all 6 character sprite sheets from pixel-agents (MIT licensed)
import char0 from '../../assets/chars/char_0.png';
import char1 from '../../assets/chars/char_1.png';
import char2 from '../../assets/chars/char_2.png';
import char3 from '../../assets/chars/char_3.png';
import char4 from '../../assets/chars/char_4.png';
import char5 from '../../assets/chars/char_5.png';

const CHAR_SHEETS = [char0, char1, char2, char3, char4, char5];

// Sprite sheet layout:
//   3 rows: down (0), up (1), right (2)
//   7 cols: walk0, walk1, walk2, type0, type1, read0, read1
// Each frame: 16px wide × 32px tall
const FRAME_W = 16;
const FRAME_H = 32;
const COLS = 7;

// Display size (scaled up 2x for visibility)
const SCALE = 1.5;
const DISPLAY_W = Math.round(FRAME_W * SCALE);
const DISPLAY_H = Math.round(FRAME_H * SCALE);

interface Props {
  color: string;       // used to pick a character variant
  isMoving?: boolean;
  isWorking?: boolean;
  charIndex?: number;  // directly specify which character (0-5)
}

// Map agent colors to character indices for variety
const COLOR_TO_CHAR: Record<string, number> = {};
let nextChar = 0;

function getCharIndex(color: string, override?: number): number {
  if (override !== undefined) return override % CHAR_SHEETS.length;
  if (!(color in COLOR_TO_CHAR)) {
    COLOR_TO_CHAR[color] = nextChar % CHAR_SHEETS.length;
    nextChar++;
  }
  return COLOR_TO_CHAR[color];
}

type AnimState = 'idle' | 'walk' | 'work';

// Walk: frames 0,1,2,1 (4 steps) — row 0 (facing down)
// Work: frames 3,4 (2 steps typing) — row 0
// Idle: frame 1 (standing) — row 0
function getAnimConfig(state: AnimState): { frames: number[]; speed: string } {
  switch (state) {
    case 'walk': return { frames: [0, 1, 2, 1], speed: '0.6s' };
    case 'work': return { frames: [3, 4], speed: '0.5s' };
    case 'idle': return { frames: [1], speed: '0s' };
  }
}

/**
 * Renders a pixel-agents style character using CSS sprite sheet animation.
 * Uses the actual character PNGs from the pixel-agents project.
 */
export const RobotBody = memo(function RobotBody({
  color,
  isMoving = false,
  isWorking = false,
  charIndex,
}: Props) {
  const idx = getCharIndex(color, charIndex);
  const sheet = CHAR_SHEETS[idx];
  const animState: AnimState = isMoving ? 'walk' : isWorking ? 'work' : 'idle';
  const { frames, speed } = getAnimConfig(animState);
  const row = 0; // facing down (front-facing)

  // Build a strip of the needed frames by using multiple background positions
  // We use a single div with CSS animation stepping through background-position-x
  const frameCount = frames.length;

  // For multi-frame: we create a wider div and step through it
  // Each "virtual frame" positions the background to show the correct sprite frame
  const bgPositions = useMemo(() =>
    frames.map(col => `-${col * DISPLAY_W}px -${row * DISPLAY_H}px`),
    [frames, row]
  );

  if (frameCount === 1) {
    // Static frame — no animation needed
    return (
      <div style={{
        width: DISPLAY_W,
        height: DISPLAY_H,
        backgroundImage: `url(${sheet})`,
        backgroundSize: `${COLS * DISPLAY_W}px auto`,
        backgroundPosition: bgPositions[0],
        backgroundRepeat: 'no-repeat',
        imageRendering: 'pixelated',
      }} />
    );
  }

  // Animated: use CSS keyframes via a strip approach
  // We render the div at frameCount * width and scroll through
  return (
    <div style={{ width: DISPLAY_W, height: DISPLAY_H, overflow: 'hidden' }}>
      <div style={{
        display: 'flex',
        width: DISPLAY_W * frameCount,
        height: DISPLAY_H,
        animation: `spriteWalk ${speed} steps(${frameCount}) infinite`,
      }}>
        {frames.map((col, i) => (
          <div key={i} style={{
            width: DISPLAY_W,
            height: DISPLAY_H,
            flexShrink: 0,
            backgroundImage: `url(${sheet})`,
            backgroundSize: `${COLS * DISPLAY_W}px auto`,
            backgroundPosition: `-${col * DISPLAY_W}px -${row * DISPLAY_H}px`,
            backgroundRepeat: 'no-repeat',
            imageRendering: 'pixelated',
          }} />
        ))}
      </div>
    </div>
  );
});
