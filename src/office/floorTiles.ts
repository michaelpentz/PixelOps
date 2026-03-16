/**
 * Floor tile pattern storage and caching.
 *
 * Stores grayscale floor patterns loaded from individual PNGs in assets/floors/.
 * Uses shared colorize module for HSL tinting (Photoshop-style Colorize).
 * Caches colorized SpriteData by (pattern, h, s, b, c) key.
 */

import { FALLBACK_FLOOR_COLOR, TILE_SIZE } from './constants';
import { clearColorizeCache, getColorizedSprite } from './colorize';
import type { FloorColor, SpriteData } from './types';

// Import floor tile PNGs
import floor0Png from '../assets/tiles/floor_0.png';
import floor1Png from '../assets/tiles/floor_1.png';
import floor2Png from '../assets/tiles/floor_2.png';
import floor3Png from '../assets/tiles/floor_3.png';
import floor4Png from '../assets/tiles/floor_4.png';
import floor5Png from '../assets/tiles/floor_5.png';
import floor6Png from '../assets/tiles/floor_6.png';
import floor7Png from '../assets/tiles/floor_7.png';
import floor8Png from '../assets/tiles/floor_8.png';

const FLOOR_PNGS = [floor0Png, floor1Png, floor2Png, floor3Png, floor4Png, floor5Png, floor6Png, floor7Png, floor8Png];

/** Default solid gray 16×16 tile used when floor tile PNGs are not loaded */
const DEFAULT_FLOOR_SPRITE: SpriteData = Array.from(
  { length: TILE_SIZE },
  () => Array(TILE_SIZE).fill(FALLBACK_FLOOR_COLOR) as string[],
);

/** Module-level storage for floor tile sprites (set once on load) */
let floorSprites: SpriteData[] = [];

/** Wall color constant */
export const WALL_COLOR = '#3A3A5C';

/** Set floor tile sprites (called once when extension sends floorTilesLoaded) */
export function setFloorSprites(sprites: SpriteData[]): void {
  floorSprites = sprites;
  clearColorizeCache();
}

/** Get the raw (grayscale) floor sprite for a pattern index (1-7 -> array index 0-6).
 *  Falls back to the default solid gray tile when floors.png is not loaded. */
export function getFloorSprite(patternIndex: number): SpriteData | null {
  const idx = patternIndex - 1;
  if (idx < 0) return null;
  if (idx < floorSprites.length) return floorSprites[idx];
  // No PNG sprites loaded — return default solid tile for any valid pattern index
  if (floorSprites.length === 0 && patternIndex >= 1) return DEFAULT_FLOOR_SPRITE;
  return null;
}

/** Check if floor sprites are available (always true — falls back to default solid tile) */
export function hasFloorSprites(): boolean {
  return true;
}

/** Get count of available floor patterns (at least 1 for the default solid tile) */
export function getFloorPatternCount(): number {
  return floorSprites.length > 0 ? floorSprites.length : 1;
}

/** Get all floor sprites (for preview rendering, falls back to default solid tile) */
export function getAllFloorSprites(): SpriteData[] {
  return floorSprites.length > 0 ? floorSprites : [DEFAULT_FLOOR_SPRITE];
}

/**
 * Get a colorized version of a floor sprite.
 * Uses Photoshop-style Colorize: grayscale -> HSL with given hue/saturation,
 * then brightness/contrast adjustment.
 */
export function getColorizedFloorSprite(patternIndex: number, color: FloorColor): SpriteData {
  const key = `floor-${patternIndex}-${color.h}-${color.s}-${color.b}-${color.c}`;

  const base = getFloorSprite(patternIndex);
  if (!base) {
    // Return a 16x16 magenta error tile
    const err: SpriteData = Array.from({ length: 16 }, () => Array(16).fill('#FF00FF'));
    return err;
  }

  // Floor tiles are always colorized (grayscale patterns need Photoshop-style Colorize)
  return getColorizedSprite(key, base, { ...color, colorize: true });
}

/** Parse a PNG into a SpriteData (2D hex color array) */
function loadFloorPng(url: string): Promise<SpriteData> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, img.width, img.height).data;
      const sprite: SpriteData = [];
      for (let y = 0; y < img.height; y++) {
        const row: string[] = [];
        for (let x = 0; x < img.width; x++) {
          const i = (y * img.width + x) * 4;
          const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
          if (a < 128) {
            row.push('');
          } else {
            row.push('#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join(''));
          }
        }
        sprite.push(row);
      }
      resolve(sprite);
    };
    img.onerror = () => {
      // Fallback solid grey
      resolve(DEFAULT_FLOOR_SPRITE);
    };
    img.src = url;
  });
}

/** Load all floor tile PNGs and register them */
async function loadFloorSprites(): Promise<void> {
  try {
    const sprites = await Promise.all(FLOOR_PNGS.map(loadFloorPng));
    setFloorSprites(sprites);
    console.log('[floors] Loaded', sprites.length, 'floor sprites');
  } catch (e) {
    console.warn('[floors] Failed to load floor sprites:', e);
  }
}

// Auto-load on module init
loadFloorSprites();
