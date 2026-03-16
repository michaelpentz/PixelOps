/**
 * Furniture catalog: maps asset type IDs to their metadata.
 *
 * Each entry defines footprint dimensions, whether it's a desk/seat,
 * and any "on state" variant (for electronics like PCs that light up
 * when an agent is actively working at them).
 */

import type { FurnitureCatalogEntry, SpriteData } from '../types';

// ── Vite static asset imports for furniture PNGs ──────────────────────────────
import deskFrontPng from '../../assets/furniture/desk_front.png';
import deskSidePng from '../../assets/furniture/desk_side.png';
import pcOnPng from '../../assets/furniture/pc_on.png';
import pcOffPng from '../../assets/furniture/pc_off.png';
import chairFrontPng from '../../assets/furniture/chair_front.png';
import chairBackPng from '../../assets/furniture/chair_back.png';
import bookshelPng from '../../assets/furniture/bookshelf.png';
import doubleBookshelfPng from '../../assets/furniture/double_bookshelf.png';
import plantPng from '../../assets/furniture/plant.png';
import largePlantPng from '../../assets/furniture/large_plant.png';
import cactusPng from '../../assets/furniture/cactus.png';
import whiteboardPng from '../../assets/furniture/whiteboard.png';
import clockPng from '../../assets/furniture/clock.png';
import coffeePng from '../../assets/furniture/coffee.png';
import binPng from '../../assets/furniture/bin.png';
import smallPaintingPng from '../../assets/furniture/small_painting.png';
import hangingPlantPng from '../../assets/furniture/hanging_plant.png';
import potPng from '../../assets/furniture/pot.png';
import sofaFrontPng from '../../assets/furniture/sofa_front.png';
// Additional uppercase-named PNGs present in assets
import tableFrontPng from '../../assets/furniture/TABLE_FRONT.png';
import smallTableFrontPng from '../../assets/furniture/SMALL_TABLE_FRONT.png';
import smallTableSidePng from '../../assets/furniture/SMALL_TABLE_SIDE.png';
import coffeeTablePng from '../../assets/furniture/COFFEE_TABLE.png';
import cushionedChairFrontPng from '../../assets/furniture/CUSHIONED_CHAIR_FRONT.png';
import cushionedChairBackPng from '../../assets/furniture/CUSHIONED_CHAIR_BACK.png';
import cushionedChairSidePng from '../../assets/furniture/CUSHIONED_CHAIR_SIDE.png';
import cushionedBenchPng from '../../assets/furniture/CUSHIONED_BENCH.png';
import woodenBenchPng from '../../assets/furniture/WOODEN_BENCH.png';
import smallPainting2Png from '../../assets/furniture/SMALL_PAINTING_2.png';
import largePaintingPng from '../../assets/furniture/LARGE_PAINTING.png';

/** Empty transparent sprite placeholder */
const EMPTY_SPRITE: SpriteData = [['']];

/** Catalog of all furniture types */
const CATALOG: Record<string, FurnitureCatalogEntry> = {
  // ── Desks ──────────────────────────────────────────────────────
  DESK_FRONT: {
    type: 'DESK_FRONT',
    label: 'Desk (front)',
    footprintW: 3,
    footprintH: 2,
    sprite: EMPTY_SPRITE,
    isDesk: true,
    orientation: 'front',
    backgroundTiles: 1,
  },
  DESK_SIDE: {
    type: 'DESK_SIDE',
    label: 'Desk (side)',
    footprintW: 3,
    footprintH: 2,
    sprite: EMPTY_SPRITE,
    isDesk: true,
    orientation: 'right',
    backgroundTiles: 1,
    mirrorSide: true,
  },
  TABLE_FRONT: {
    type: 'TABLE_FRONT',
    label: 'Table',
    footprintW: 4,
    footprintH: 2,
    sprite: EMPTY_SPRITE,
    isDesk: true,
    orientation: 'front',
    backgroundTiles: 1,
  },
  SMALL_TABLE_FRONT: {
    type: 'SMALL_TABLE_FRONT',
    label: 'Small Table (front)',
    footprintW: 2,
    footprintH: 2,
    sprite: EMPTY_SPRITE,
    isDesk: true,
    orientation: 'front',
    backgroundTiles: 1,
  },
  SMALL_TABLE_SIDE: {
    type: 'SMALL_TABLE_SIDE',
    label: 'Small Table (side)',
    footprintW: 2,
    footprintH: 2,
    sprite: EMPTY_SPRITE,
    isDesk: true,
    orientation: 'right',
    backgroundTiles: 1,
    mirrorSide: true,
  },
  COFFEE_TABLE: {
    type: 'COFFEE_TABLE',
    label: 'Coffee Table',
    footprintW: 2,
    footprintH: 2,
    sprite: EMPTY_SPRITE,
    isDesk: false,
  },

  // ── Chairs (seats) ─────────────────────────────────────────────
  CHAIR_FRONT: {
    type: 'CHAIR_FRONT',
    label: 'Chair (front)',
    footprintW: 1,
    footprintH: 1,
    sprite: EMPTY_SPRITE,
    isDesk: false,
    orientation: 'front',
  },
  CHAIR_BACK: {
    type: 'CHAIR_BACK',
    label: 'Chair (back)',
    footprintW: 1,
    footprintH: 1,
    sprite: EMPTY_SPRITE,
    isDesk: false,
    orientation: 'back',
  },
  CHAIR_SIDE: {
    type: 'CHAIR_SIDE',
    label: 'Chair (side)',
    footprintW: 1,
    footprintH: 1,
    sprite: EMPTY_SPRITE,
    isDesk: false,
    orientation: 'right',
    mirrorSide: true,
  },
  CUSHIONED_CHAIR_FRONT: {
    type: 'CUSHIONED_CHAIR_FRONT',
    label: 'Cushioned Chair (front)',
    footprintW: 1,
    footprintH: 1,
    sprite: EMPTY_SPRITE,
    isDesk: false,
    orientation: 'front',
  },
  CUSHIONED_CHAIR_BACK: {
    type: 'CUSHIONED_CHAIR_BACK',
    label: 'Cushioned Chair (back)',
    footprintW: 1,
    footprintH: 1,
    sprite: EMPTY_SPRITE,
    isDesk: false,
    orientation: 'back',
  },
  CUSHIONED_CHAIR_SIDE: {
    type: 'CUSHIONED_CHAIR_SIDE',
    label: 'Cushioned Chair (side)',
    footprintW: 1,
    footprintH: 1,
    sprite: EMPTY_SPRITE,
    isDesk: false,
    orientation: 'right',
    mirrorSide: true,
  },
  WOODEN_CHAIR_SIDE: {
    type: 'WOODEN_CHAIR_SIDE',
    label: 'Wooden Chair (side)',
    footprintW: 1,
    footprintH: 1,
    sprite: EMPTY_SPRITE,
    isDesk: false,
    orientation: 'right',
    mirrorSide: true,
  },
  WOODEN_CHAIR_FRONT: {
    type: 'WOODEN_CHAIR_FRONT',
    label: 'Wooden Chair (front)',
    footprintW: 1,
    footprintH: 1,
    sprite: EMPTY_SPRITE,
    isDesk: false,
    orientation: 'front',
  },
  WOODEN_CHAIR_BACK: {
    type: 'WOODEN_CHAIR_BACK',
    label: 'Wooden Chair (back)',
    footprintW: 1,
    footprintH: 1,
    sprite: EMPTY_SPRITE,
    isDesk: false,
    orientation: 'back',
  },
  CUSHIONED_BENCH: {
    type: 'CUSHIONED_BENCH',
    label: 'Cushioned Bench',
    footprintW: 2,
    footprintH: 1,
    sprite: EMPTY_SPRITE,
    isDesk: false,
    orientation: 'front',
  },
  WOODEN_BENCH: {
    type: 'WOODEN_BENCH',
    label: 'Wooden Bench',
    footprintW: 2,
    footprintH: 1,
    sprite: EMPTY_SPRITE,
    isDesk: false,
    orientation: 'front',
  },

  // ── Sofas ──────────────────────────────────────────────────────
  SOFA_FRONT: {
    type: 'SOFA_FRONT',
    label: 'Sofa (front)',
    footprintW: 3,
    footprintH: 1,
    sprite: EMPTY_SPRITE,
    isDesk: false,
    orientation: 'front',
  },
  SOFA_BACK: {
    type: 'SOFA_BACK',
    label: 'Sofa (back)',
    footprintW: 3,
    footprintH: 1,
    sprite: EMPTY_SPRITE,
    isDesk: false,
    orientation: 'back',
  },
  SOFA_SIDE: {
    type: 'SOFA_SIDE',
    label: 'Sofa (side)',
    footprintW: 1,
    footprintH: 3,
    sprite: EMPTY_SPRITE,
    isDesk: false,
    orientation: 'right',
    mirrorSide: true,
  },

  // ── Electronics ────────────────────────────────────────────────
  PC_FRONT_OFF: {
    type: 'PC_FRONT_OFF',
    label: 'PC (front, off)',
    footprintW: 1,
    footprintH: 1,
    sprite: EMPTY_SPRITE,
    isDesk: false,
    canPlaceOnSurfaces: true,
    surfaceOffsetX: 3,
    surfaceOffsetY: 2,
    backgroundTiles: 1,
  },
  PC_FRONT_ON: {
    type: 'PC_FRONT_ON',
    label: 'PC (front, on)',
    footprintW: 1,
    footprintH: 1,
    sprite: EMPTY_SPRITE,
    isDesk: false,
    canPlaceOnSurfaces: true,
    surfaceOffsetX: 3,
    surfaceOffsetY: 2,
    backgroundTiles: 1,
  },
  PC_SIDE: {
    type: 'PC_SIDE',
    label: 'PC (side)',
    footprintW: 1,
    footprintH: 1,
    sprite: EMPTY_SPRITE,
    isDesk: false,
    canPlaceOnSurfaces: true,
    backgroundTiles: 1,
    mirrorSide: true,
  },
  PC_SIDE_ON: {
    type: 'PC_SIDE_ON',
    label: 'PC (side, on)',
    footprintW: 1,
    footprintH: 1,
    sprite: EMPTY_SPRITE,
    isDesk: false,
    canPlaceOnSurfaces: true,
    backgroundTiles: 1,
    mirrorSide: true,
  },

  // ── Decor & Plants ─────────────────────────────────────────────
  PLANT: {
    type: 'PLANT',
    label: 'Plant',
    footprintW: 1,
    footprintH: 2,
    sprite: EMPTY_SPRITE,
    isDesk: false,
  },
  PLANT_2: {
    type: 'PLANT_2',
    label: 'Plant 2',
    footprintW: 1,
    footprintH: 2,
    sprite: EMPTY_SPRITE,
    isDesk: false,
  },
  LARGE_PLANT: {
    type: 'LARGE_PLANT',
    label: 'Large Plant',
    footprintW: 2,
    footprintH: 3,
    sprite: EMPTY_SPRITE,
    isDesk: false,
  },
  HANGING_PLANT: {
    type: 'HANGING_PLANT',
    label: 'Hanging Plant',
    footprintW: 1,
    footprintH: 1,
    sprite: EMPTY_SPRITE,
    isDesk: false,
    canPlaceOnWalls: true,
  },
  CACTUS: {
    type: 'CACTUS',
    label: 'Cactus',
    footprintW: 1,
    footprintH: 2,
    sprite: EMPTY_SPRITE,
    isDesk: false,
  },
  POT: {
    type: 'POT',
    label: 'Pot',
    footprintW: 1,
    footprintH: 1,
    sprite: EMPTY_SPRITE,
    isDesk: false,
  },
  BOOKSHELF: {
    type: 'BOOKSHELF',
    label: 'Bookshelf',
    footprintW: 1,
    footprintH: 2,
    sprite: EMPTY_SPRITE,
    isDesk: false,
    canPlaceOnWalls: true,
  },
  DOUBLE_BOOKSHELF: {
    type: 'DOUBLE_BOOKSHELF',
    label: 'Double Bookshelf',
    footprintW: 2,
    footprintH: 2,
    sprite: EMPTY_SPRITE,
    isDesk: false,
    canPlaceOnWalls: true,
  },
  WHITEBOARD: {
    type: 'WHITEBOARD',
    label: 'Whiteboard',
    footprintW: 2,
    footprintH: 2,
    sprite: EMPTY_SPRITE,
    isDesk: false,
    canPlaceOnWalls: true,
  },
  CLOCK: {
    type: 'CLOCK',
    label: 'Clock',
    footprintW: 1,
    footprintH: 1,
    sprite: EMPTY_SPRITE,
    isDesk: false,
    canPlaceOnWalls: true,
  },
  SMALL_PAINTING: {
    type: 'SMALL_PAINTING',
    label: 'Small Painting',
    footprintW: 1,
    footprintH: 1,
    sprite: EMPTY_SPRITE,
    isDesk: false,
    canPlaceOnWalls: true,
  },
  SMALL_PAINTING_2: {
    type: 'SMALL_PAINTING_2',
    label: 'Small Painting 2',
    footprintW: 1,
    footprintH: 1,
    sprite: EMPTY_SPRITE,
    isDesk: false,
    canPlaceOnWalls: true,
  },
  LARGE_PAINTING: {
    type: 'LARGE_PAINTING',
    label: 'Large Painting',
    footprintW: 2,
    footprintH: 1,
    sprite: EMPTY_SPRITE,
    isDesk: false,
    canPlaceOnWalls: true,
  },
  BIN: {
    type: 'BIN',
    label: 'Bin',
    footprintW: 1,
    footprintH: 1,
    sprite: EMPTY_SPRITE,
    isDesk: false,
  },
  COFFEE: {
    type: 'COFFEE',
    label: 'Coffee',
    footprintW: 1,
    footprintH: 1,
    sprite: EMPTY_SPRITE,
    isDesk: false,
    canPlaceOnSurfaces: true,
    surfaceOffsetX: 3,
    surfaceOffsetY: 2,
  },
};

// ════════════════════════════════════════════════════════════════
// PNG sprite parsing
// ════════════════════════════════════════════════════════════════

/**
 * Load a PNG from a URL and parse it into a SpriteData (2D array of hex color strings).
 * Transparent pixels (alpha < 128) become ''. Opaque pixels become '#RRGGBB'.
 * Semi-transparent pixels become '#RRGGBBAA'.
 */
/** Map of furniture type → loaded HTMLImageElement for direct rendering */
export const furnitureImages = new Map<string, HTMLImageElement>();

function loadFurniturePng(url: string): Promise<SpriteData> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      // Create a SpriteData placeholder with correct dimensions
      // The actual rendering uses the source image directly via furnitureImages
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      const sprite: SpriteData = [];

      // We still need a non-empty SpriteData for the getCachedSprite path
      // Use a simple approach: draw to canvas, read back, force opaque
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d')!;

      // Draw on a dark background to eliminate alpha issues
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0);

      // Now read back — draw again on transparent canvas to detect truly transparent pixels
      const canvas2 = document.createElement('canvas');
      canvas2.width = w;
      canvas2.height = h;
      const ctx2 = canvas2.getContext('2d')!;
      ctx2.drawImage(img, 0, 0);
      const alphaData = ctx2.getImageData(0, 0, w, h).data;

      // Read the composited (opaque background) version
      const { data } = ctx.getImageData(0, 0, w, h);

      for (let y = 0; y < h; y++) {
        const row: string[] = [];
        for (let x = 0; x < w; x++) {
          const idx = (y * w + x) * 4;
          const a = alphaData[idx + 3]; // alpha from transparent canvas
          if (a < 10) {
            row.push('');
          } else {
            // Use colors from opaque-background version (no alpha artifacts)
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            row.push(
              `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`.toUpperCase(),
            );
          }
        }
        sprite.push(row);
      }
      resolve(sprite);
    };
    img.onerror = reject;
    img.src = url;
  });
}

// ════════════════════════════════════════════════════════════════
// Auto-load furniture sprites on module initialization
// ════════════════════════════════════════════════════════════════

/**
 * Load all furniture PNGs and update catalog entries in place.
 * Called immediately on module load; catalog entries start with EMPTY_SPRITE
 * and are updated once images resolve — the renderer skips empty sprites until then.
 */
export function loadFurnitureSprites(): Promise<void> {
  /** Helper: load one PNG and assign its sprite to one or more catalog keys */
  function loadAndAssign(url: string, ...keys: string[]): Promise<void> {
    return loadFurniturePng(url).then((sprite) => {
      for (const key of keys) {
        if (CATALOG[key]) {
          CATALOG[key].sprite = sprite;
        }
      }
    });
  }

  // Also load raw images for direct rendering
  function loadImage(url: string, ...keys: string[]): void {
    const img = new Image();
    img.onload = () => {
      for (const key of keys) {
        furnitureImages.set(key, img);
      }
    };
    img.src = url;
  }

  // Load raw images for direct rendering (no pixel parsing, no alpha issues)
  loadImage(deskFrontPng, 'DESK_FRONT');
  loadImage(deskSidePng, 'DESK_SIDE');
  loadImage(tableFrontPng, 'TABLE_FRONT');
  loadImage(pcOnPng, 'PC_FRONT_ON', 'PC_SIDE_ON');
  loadImage(pcOffPng, 'PC_FRONT_OFF', 'PC_SIDE');
  loadImage(chairBackPng, 'CHAIR_BACK', 'WOODEN_CHAIR_BACK');
  loadImage(chairFrontPng, 'CHAIR_FRONT', 'WOODEN_CHAIR_FRONT');
  loadImage(plantPng, 'PLANT', 'PLANT_2');
  loadImage(largePlantPng, 'LARGE_PLANT');
  loadImage(cactusPng, 'CACTUS');
  loadImage(bookshelPng, 'BOOKSHELF');
  loadImage(doubleBookshelfPng, 'DOUBLE_BOOKSHELF');
  loadImage(whiteboardPng, 'WHITEBOARD');
  loadImage(clockPng, 'CLOCK');
  loadImage(smallPaintingPng, 'SMALL_PAINTING');
  loadImage(binPng, 'BIN');
  loadImage(coffeePng, 'COFFEE');
  loadImage(potPng, 'POT');
  loadImage(hangingPlantPng, 'HANGING_PLANT');

  return Promise.all([
    // Desks
    loadAndAssign(deskFrontPng, 'DESK_FRONT'),
    loadAndAssign(deskSidePng, 'DESK_SIDE'),
    loadAndAssign(tableFrontPng, 'TABLE_FRONT'),
    loadAndAssign(smallTableFrontPng, 'SMALL_TABLE_FRONT'),
    loadAndAssign(smallTableSidePng, 'SMALL_TABLE_SIDE'),
    loadAndAssign(coffeeTablePng, 'COFFEE_TABLE'),
    // Chairs
    loadAndAssign(chairFrontPng, 'CHAIR_FRONT', 'WOODEN_CHAIR_FRONT'),
    loadAndAssign(chairBackPng, 'CHAIR_BACK', 'WOODEN_CHAIR_BACK'),
    loadAndAssign(cushionedChairFrontPng, 'CUSHIONED_CHAIR_FRONT'),
    loadAndAssign(cushionedChairBackPng, 'CUSHIONED_CHAIR_BACK'),
    loadAndAssign(cushionedChairSidePng, 'CUSHIONED_CHAIR_SIDE', 'WOODEN_CHAIR_SIDE', 'CHAIR_SIDE'),
    loadAndAssign(cushionedBenchPng, 'CUSHIONED_BENCH'),
    loadAndAssign(woodenBenchPng, 'WOODEN_BENCH'),
    // Sofas
    loadAndAssign(sofaFrontPng, 'SOFA_FRONT'),
    // Electronics
    loadAndAssign(pcOnPng, 'PC_FRONT_ON', 'PC_SIDE_ON'),
    loadAndAssign(pcOffPng, 'PC_FRONT_OFF', 'PC_SIDE'),
    // Decor & Plants
    loadAndAssign(plantPng, 'PLANT', 'PLANT_2'),
    loadAndAssign(largePlantPng, 'LARGE_PLANT'),
    loadAndAssign(hangingPlantPng, 'HANGING_PLANT'),
    loadAndAssign(cactusPng, 'CACTUS'),
    loadAndAssign(potPng, 'POT'),
    loadAndAssign(bookshelPng, 'BOOKSHELF'),
    loadAndAssign(doubleBookshelfPng, 'DOUBLE_BOOKSHELF'),
    loadAndAssign(whiteboardPng, 'WHITEBOARD'),
    loadAndAssign(clockPng, 'CLOCK'),
    loadAndAssign(smallPaintingPng, 'SMALL_PAINTING'),
    loadAndAssign(smallPainting2Png, 'SMALL_PAINTING_2'),
    loadAndAssign(largePaintingPng, 'LARGE_PAINTING'),
    loadAndAssign(binPng, 'BIN'),
    loadAndAssign(coffeePng, 'COFFEE'),
  ]).then(() => undefined);
}

// Kick off loading immediately when this module is imported
loadFurnitureSprites().catch((err) => {
  console.warn('[furnitureCatalog] Failed to load furniture sprites:', err);
});

// ════════════════════════════════════════════════════════════════
// Catalog accessors
// ════════════════════════════════════════════════════════════════

/** Map from "off" type → "on" type for electronics auto-state */
const ON_STATE_MAP: Record<string, string> = {
  PC_FRONT_OFF: 'PC_FRONT_ON',
  PC_SIDE: 'PC_SIDE_ON',
};

/** Animation frame sequences: type → list of frame types */
const ANIMATION_FRAMES: Record<string, string[]> = {
  // PC on-state could animate if desired — empty for now
};

/** Look up a catalog entry by type string (ignores ":left" mirror suffix) */
export function getCatalogEntry(type: string): FurnitureCatalogEntry | null {
  const baseType = type.includes(':') ? type.split(':')[0] : type;
  return CATALOG[baseType] ?? null;
}

/** Get the "on" state type for an electronics item, or same type if no on-state */
export function getOnStateType(type: string): string {
  const baseType = type.includes(':') ? type.split(':')[0] : type;
  const suffix = type.includes(':') ? ':' + type.split(':')[1] : '';
  const onType = ON_STATE_MAP[baseType];
  return onType ? onType + suffix : type;
}

/** Get animation frame type sequence for an on-state type, or null if not animated */
export function getAnimationFrames(type: string): string[] | null {
  return ANIMATION_FRAMES[type] ?? null;
}
