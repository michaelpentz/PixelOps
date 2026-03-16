/**
 * Layout serialization helpers.
 *
 * Converts an OfficeLayout (the persistent JSON model) into runtime data
 * structures used by the engine: tile map, seat map, blocked-tile set,
 * and furniture instance list.
 */

import { DEFAULT_COLS, DEFAULT_ROWS } from '../constants';
import type {
  FurnitureInstance,
  OfficeLayout,
  PlacedFurniture,
  Seat,
  TileType as TileTypeVal,
} from '../types';
import { Direction, TILE_SIZE, TileType } from '../types';
import { getCatalogEntry } from './furnitureCatalog';

// ── Default layout ───────────────────────────────────────────────

/** Create a minimal default office layout (all floor tiles, no furniture) */
export function createDefaultLayout(): OfficeLayout {
  const cols = DEFAULT_COLS;
  const rows = DEFAULT_ROWS;
  const tiles: TileTypeVal[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // Border = wall, interior = floor
      if (r === 0 || r === rows - 1 || c === 0 || c === cols - 1) {
        tiles.push(TileType.WALL);
      } else {
        tiles.push(TileType.FLOOR_1);
      }
    }
  }
  return {
    version: 1,
    cols,
    rows,
    tiles,
    furniture: [],
  };
}

// ── Tile map ─────────────────────────────────────────────────────

/** Convert flat tile array in layout → 2D [row][col] tile map */
export function layoutToTileMap(layout: OfficeLayout): TileTypeVal[][] {
  const { cols, rows, tiles } = layout;
  const map: TileTypeVal[][] = [];
  for (let r = 0; r < rows; r++) {
    const row: TileTypeVal[] = [];
    for (let c = 0; c < cols; c++) {
      row.push((tiles[r * cols + c] ?? TileType.WALL) as TileTypeVal);
    }
    map.push(row);
  }
  return map;
}

// ── Blocked tiles ────────────────────────────────────────────────

/**
 * Return the set of tile coordinates blocked by furniture footprints.
 * Tiles within `backgroundTiles` rows from the top of the footprint
 * are still blocked (they just allow placement on top of them).
 */
export function getBlockedTiles(furniture: PlacedFurniture[]): Set<string> {
  const blocked = new Set<string>();
  for (const item of furniture) {
    const entry = getCatalogEntry(item.type);
    if (!entry) continue;
    for (let dr = 0; dr < entry.footprintH; dr++) {
      for (let dc = 0; dc < entry.footprintW; dc++) {
        blocked.add(`${item.col + dc},${item.row + dr}`);
      }
    }
  }
  return blocked;
}

// ── Seats ────────────────────────────────────────────────────────

/**
 * Determine seat facing direction from chair type orientation.
 *
 * Orientation  → agent faces
 * 'front'      → DOWN  (facing the viewer / toward the desk below)
 * 'back'       → UP    (facing away from viewer)
 * 'right'      → RIGHT (facing right, toward a side desk)
 * 'left' suffix→ LEFT  (mirror of right)
 */
function chairFacingDir(type: string): Direction {
  const isLeft = type.endsWith(':left');
  const entry = getCatalogEntry(type);
  const orientation = entry?.orientation ?? 'front';
  if (isLeft) return Direction.LEFT;
  switch (orientation) {
    case 'back':
      return Direction.UP;
    case 'right':
      return Direction.RIGHT;
    case 'left':
      return Direction.LEFT;
    default:
      return Direction.DOWN;
  }
}

/** Known chair/seat type names (base types without mirror suffix) */
const SEAT_TYPES = new Set([
  'CHAIR_FRONT',
  'CHAIR_BACK',
  'CHAIR_SIDE',
  'CUSHIONED_CHAIR_FRONT',
  'CUSHIONED_CHAIR_BACK',
  'CUSHIONED_CHAIR_SIDE',
  'WOODEN_CHAIR_FRONT',
  'WOODEN_CHAIR_BACK',
  'WOODEN_CHAIR_SIDE',
  'CUSHIONED_BENCH',
  'WOODEN_BENCH',
  'SOFA_FRONT',
  'SOFA_BACK',
  'SOFA_SIDE',
]);

function isSeatType(type: string): boolean {
  const base = type.includes(':') ? type.split(':')[0] : type;
  return SEAT_TYPES.has(base);
}

/** Build the map of seat UIDs → Seat objects from placed furniture */
export function layoutToSeats(furniture: PlacedFurniture[]): Map<string, Seat> {
  const seats = new Map<string, Seat>();
  for (const item of furniture) {
    if (!isSeatType(item.type)) continue;
    const entry = getCatalogEntry(item.type);
    if (!entry) continue;

    const facingDir = chairFacingDir(item.type);

    // For multi-tile seats (e.g. benches, sofas), create one seat per column/row
    // For simplicity, create one seat at the first tile of the footprint
    // Benches: each tile column gets a seat
    for (let dc = 0; dc < entry.footprintW; dc++) {
      for (let dr = 0; dr < entry.footprintH; dr++) {
        // Only use tiles that are "seat tiles" (not just footprint)
        // For simple 1×1 chairs: single seat at item col/row
        // For benches/sofas: seat per cell, use a sub-uid
        const seatKey = (entry.footprintW * entry.footprintH > 1)
          ? `${item.uid}:${dc}-${dr}`
          : item.uid;
        seats.set(seatKey, {
          uid: item.uid,
          seatCol: item.col + dc,
          seatRow: item.row + dr,
          facingDir,
          assigned: false,
        });
        // For simple chairs stop after the first cell
        if (entry.footprintW === 1 && entry.footprintH === 1) break;
      }
      if (entry.footprintW === 1 && entry.footprintH === 1) break;
    }
  }
  return seats;
}

// ── Furniture instances ──────────────────────────────────────────

/**
 * Convert placed furniture items into renderable FurnitureInstance objects.
 * The sprite field is left as an empty placeholder here; the actual sprites
 * are resolved at render time via the sprite loading pipeline.
 */
export function layoutToFurnitureInstances(furniture: PlacedFurniture[]): FurnitureInstance[] {
  const instances: FurnitureInstance[] = [];
  for (const item of furniture) {
    const entry = getCatalogEntry(item.type);
    if (!entry) continue;

    const isMirrored = item.type.endsWith(':left');
    const baseType = item.type.includes(':') ? item.type.split(':')[0] : item.type;
    const isSeat = SEAT_TYPES.has(baseType);

    // Pixel top-left position
    const isRightPC = item.uid.includes('-r-') && entry.canPlaceOnSurfaces;
    const instanceOffsetX = isRightPC ? -2 : (entry.surfaceOffsetX ?? 0);
    const x = item.col * TILE_SIZE + instanceOffsetX;
    // Chairs render 1 tile higher than their tile position (visual only)
    const seatRenderOffset = isSeat ? -TILE_SIZE : 0;
    const y = item.row * TILE_SIZE + (entry.surfaceOffsetY ?? 0) + seatRenderOffset;
    // Z-order (all relative to natural Y position):
    //   desks (0) → walking agents (16) → sitting agents (48) → chairs (56) → plants (64)
    const isPlant = ['PLANT', 'PLANT_2', 'LARGE_PLANT', 'CACTUS', 'HANGING_PLANT'].includes(
      item.type.includes(':') ? item.type.split(':')[0] : item.type
    );
    const zBoost = entry.canPlaceOnSurfaces ? TILE_SIZE * 2
      : isSeat ? TILE_SIZE * 5    // 80 — in front of sitting agents (48)
      : isPlant ? TILE_SIZE * 6   // 96 — in front of chairs
      : 0;
    const zY = (item.row + entry.footprintH) * TILE_SIZE + zBoost;

    instances.push({
      sprite: entry.sprite,
      furnitureType: baseType,
      x,
      y,
      zY,
      mirrored: isMirrored || undefined,
    });
  }
  return instances;
}
