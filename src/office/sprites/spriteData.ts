import { adjustSprite } from '../colorize';
import type { Direction, FloorColor, SpriteData } from '../types';
import { Direction as Dir } from '../types';
import bubblePermissionData from './bubble-permission.json';
import bubbleWaitingData from './bubble-waiting.json';

// Vite static asset imports for character PNG sprite sheets
import char0Url from '../../assets/chars/char_0.png';
import char1Url from '../../assets/chars/char_1.png';
import char2Url from '../../assets/chars/char_2.png';
import char3Url from '../../assets/chars/char_3.png';
import char4Url from '../../assets/chars/char_4.png';
import char5Url from '../../assets/chars/char_5.png';

// ── Speech Bubble Sprites ───────────────────────────────────────

interface BubbleSpriteJson {
  palette: Record<string, string>;
  pixels: string[][];
}

function resolveBubbleSprite(data: BubbleSpriteJson): SpriteData {
  return data.pixels.map((row) => row.map((key) => data.palette[key] ?? key));
}

/** Permission bubble: white square with "..." in amber, and a tail pointer (11x13) */
export const BUBBLE_PERMISSION_SPRITE: SpriteData = resolveBubbleSprite(bubblePermissionData);

/** Waiting bubble: white square with green checkmark, and a tail pointer (11x13) */
export const BUBBLE_WAITING_SPRITE: SpriteData = resolveBubbleSprite(bubbleWaitingData);

// ════════════════════════════════════════════════════════════════
// PNG sprite sheet parsing
// ════════════════════════════════════════════════════════════════

/**
 * Character sprite sheet layout:
 * - Each sheet contains 3 rows (down, up, right) × 7 columns of frames
 * - Frame size: 16px wide × 32px tall
 * - Column layout: walk[0], walk[1], walk[2], type[0], type[1], read[0], read[1]
 */
const FRAME_W = 16;
const FRAME_H = 32;
const FRAMES_PER_DIR = 7;
// 3 directions in each sheet: down, up, right (left is flipped from right)

/**
 * Parse a single frame from a canvas ImageData at a given grid position.
 * Returns a SpriteData (2D array of hex color strings).
 */
function parseFrame(imageData: ImageData, frameCol: number, frameRow: number): SpriteData {
  const { data, width } = imageData;
  const sprite: SpriteData = [];
  const startX = frameCol * FRAME_W;
  const startY = frameRow * FRAME_H;

  for (let y = 0; y < FRAME_H; y++) {
    const row: string[] = [];
    for (let x = 0; x < FRAME_W; x++) {
      const idx = ((startY + y) * width + (startX + x)) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const a = data[idx + 3];

      if (a === 0) {
        row.push('');
      } else {
        // Reverse pre-multiplied alpha to get true RGB values
        const scale = a < 255 ? 255 / a : 1;
        const tr = Math.min(255, Math.round(r * scale));
        const tg = Math.min(255, Math.round(g * scale));
        const tb = Math.min(255, Math.round(b * scale));
        row.push(
          `#${tr.toString(16).padStart(2, '0')}${tg.toString(16).padStart(2, '0')}${tb.toString(16).padStart(2, '0')}`.toUpperCase(),
        );
      }
    }
    sprite.push(row);
  }
  return sprite;
}

interface LoadedCharacterData {
  down: SpriteData[];
  up: SpriteData[];
  right: SpriteData[];
}

/**
 * Load a character sprite sheet PNG and parse it into direction-indexed frame arrays.
 * Returns a promise that resolves to a LoadedCharacterData object.
 */
function loadCharacterSheet(url: string): Promise<LoadedCharacterData> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      // Store the source image for direct rendering
      characterImages.push(img);

      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

      const down: SpriteData[] = [];
      const up: SpriteData[] = [];
      const right: SpriteData[] = [];

      for (let col = 0; col < FRAMES_PER_DIR; col++) {
        down.push(parseFrame(imageData, col, 0));
        up.push(parseFrame(imageData, col, 1));
        right.push(parseFrame(imageData, col, 2));
      }

      resolve({ down, up, right });
    };
    img.onerror = reject;
    img.src = url;
  });
}

// ════════════════════════════════════════════════════════════════
// Loaded character sprites (from PNG assets)
// ════════════════════════════════════════════════════════════════

let loadedCharacters: LoadedCharacterData[] | null = null;

/** Source images for direct rendering (bypasses pixel parsing alpha issues) */
export const characterImages: HTMLImageElement[] = [];

/** Set pre-colored character sprites loaded from PNG assets. */
export function setCharacterTemplates(data: LoadedCharacterData[]): void {
  loadedCharacters = data;
  // Clear cache so sprites are rebuilt from loaded data
  spriteCache.clear();
}

/** Flip a SpriteData horizontally (for generating left sprites from right) */
export function flipSpriteHorizontal(sprite: SpriteData): SpriteData {
  return sprite.map((row) => [...row].reverse());
}

// ════════════════════════════════════════════════════════════════
// Auto-load character sprites on module initialization
// ════════════════════════════════════════════════════════════════

const CHAR_URLS = [char0Url, char1Url, char2Url, char3Url, char4Url, char5Url];

/** Load all 6 character PNG sheets and populate the sprite cache. */
export function loadCharacterSprites(): Promise<void> {
  return Promise.all(CHAR_URLS.map(loadCharacterSheet)).then((chars) => {
    setCharacterTemplates(chars);
  });
}

// Kick off loading immediately when this module is imported
loadCharacterSprites().catch((err) => {
  console.warn('[spriteData] Failed to load character sprites:', err);
});

// ════════════════════════════════════════════════════════════════
// Sprite resolution + caching
// ════════════════════════════════════════════════════════════════

export interface CharacterSprites {
  walk: Record<Direction, [SpriteData, SpriteData, SpriteData, SpriteData]>;
  typing: Record<Direction, [SpriteData, SpriteData]>;
  reading: Record<Direction, [SpriteData, SpriteData]>;
}

const spriteCache = new Map<string, CharacterSprites>();

/** Apply hue shift to every sprite in a CharacterSprites set */
function hueShiftSprites(sprites: CharacterSprites, hueShift: number): CharacterSprites {
  const color: FloorColor = { h: hueShift, s: 0, b: 0, c: 0 };
  const shift = (s: SpriteData) => adjustSprite(s, color);
  const shiftWalk = (
    arr: [SpriteData, SpriteData, SpriteData, SpriteData],
  ): [SpriteData, SpriteData, SpriteData, SpriteData] => [
    shift(arr[0]),
    shift(arr[1]),
    shift(arr[2]),
    shift(arr[3]),
  ];
  const shiftPair = (arr: [SpriteData, SpriteData]): [SpriteData, SpriteData] => [
    shift(arr[0]),
    shift(arr[1]),
  ];
  return {
    walk: {
      [Dir.DOWN]: shiftWalk(sprites.walk[Dir.DOWN]),
      [Dir.UP]: shiftWalk(sprites.walk[Dir.UP]),
      [Dir.RIGHT]: shiftWalk(sprites.walk[Dir.RIGHT]),
      [Dir.LEFT]: shiftWalk(sprites.walk[Dir.LEFT]),
    } as Record<Direction, [SpriteData, SpriteData, SpriteData, SpriteData]>,
    typing: {
      [Dir.DOWN]: shiftPair(sprites.typing[Dir.DOWN]),
      [Dir.UP]: shiftPair(sprites.typing[Dir.UP]),
      [Dir.RIGHT]: shiftPair(sprites.typing[Dir.RIGHT]),
      [Dir.LEFT]: shiftPair(sprites.typing[Dir.LEFT]),
    } as Record<Direction, [SpriteData, SpriteData]>,
    reading: {
      [Dir.DOWN]: shiftPair(sprites.reading[Dir.DOWN]),
      [Dir.UP]: shiftPair(sprites.reading[Dir.UP]),
      [Dir.RIGHT]: shiftPair(sprites.reading[Dir.RIGHT]),
      [Dir.LEFT]: shiftPair(sprites.reading[Dir.LEFT]),
    } as Record<Direction, [SpriteData, SpriteData]>,
  };
}

/** Create a transparent placeholder sprite of given dimensions */
function emptySprite(w: number, h: number): SpriteData {
  const rows: string[][] = [];
  for (let y = 0; y < h; y++) {
    rows.push(new Array(w).fill(''));
  }
  return rows;
}

export function getCharacterSprites(paletteIndex: number, hueShift = 0): CharacterSprites {
  const cacheKey = `${paletteIndex}:${hueShift}`;
  const cached = spriteCache.get(cacheKey);
  if (cached) return cached;

  let sprites: CharacterSprites;

  if (loadedCharacters) {
    // Use pre-colored character sprites directly (no palette swapping)
    const char = loadedCharacters[paletteIndex % loadedCharacters.length];
    const d = char.down;
    const u = char.up;
    const rt = char.right;
    const flip = flipSpriteHorizontal;

    sprites = {
      walk: {
        [Dir.DOWN]: [d[0], d[1], d[2], d[1]],
        [Dir.UP]: [u[0], u[1], u[2], u[1]],
        [Dir.RIGHT]: [rt[0], rt[1], rt[2], rt[1]],
        [Dir.LEFT]: [flip(rt[0]), flip(rt[1]), flip(rt[2]), flip(rt[1])],
      },
      typing: {
        [Dir.DOWN]: [d[3], d[4]],
        [Dir.UP]: [u[3], u[4]],
        [Dir.RIGHT]: [rt[3], rt[4]],
        [Dir.LEFT]: [flip(rt[3]), flip(rt[4])],
      },
      reading: {
        [Dir.DOWN]: [d[5], d[6]],
        [Dir.UP]: [u[5], u[6]],
        [Dir.RIGHT]: [rt[5], rt[6]],
        [Dir.LEFT]: [flip(rt[5]), flip(rt[6])],
      },
    };
  } else {
    // Fallback: return transparent placeholder sprites (16×24)
    const e = emptySprite(16, 24);
    const walkSet: [SpriteData, SpriteData, SpriteData, SpriteData] = [e, e, e, e];
    const pairSet: [SpriteData, SpriteData] = [e, e];
    sprites = {
      walk: {
        [Dir.DOWN]: walkSet,
        [Dir.UP]: walkSet,
        [Dir.RIGHT]: walkSet,
        [Dir.LEFT]: walkSet,
      },
      typing: {
        [Dir.DOWN]: pairSet,
        [Dir.UP]: pairSet,
        [Dir.RIGHT]: pairSet,
        [Dir.LEFT]: pairSet,
      },
      reading: {
        [Dir.DOWN]: pairSet,
        [Dir.UP]: pairSet,
        [Dir.RIGHT]: pairSet,
        [Dir.LEFT]: pairSet,
      },
    };
  }

  // Apply hue shift if non-zero
  if (hueShift !== 0) {
    sprites = hueShiftSprites(sprites, hueShift);
  }

  spriteCache.set(cacheKey, sprites);
  return sprites;
}
