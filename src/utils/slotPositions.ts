import type { StationId } from '../types/agent';
import { STATIONS } from '../data/stations';

interface Position { x: number; y: number; }

// Standby zone — horizontal row along the bottom of the map
const STANDBY_Y = 370;
const STANDBY_X_START = 20;
const STANDBY_SPACING = 56;

/** Compute a non-overlapping slot position for an agent.
 *  Idle agents go to the standby zone; active agents go to their station. */
export function getSlotPosition(stationId: StationId, slotIndex: number, isIdle: boolean = false): Position {
  if (isIdle) {
    return {
      x: STANDBY_X_START + slotIndex * STANDBY_SPACING,
      y: STANDBY_Y,
    };
  }

  const station = STATIONS.find(s => s.id === stationId);
  if (!station) return { x: 0, y: 0 };

  const cols = Math.floor((station.width - 16) / 52);
  const col = slotIndex % Math.max(cols, 1);
  const row = Math.floor(slotIndex / Math.max(cols, 1));

  return {
    x: station.x + 8 + col * 52,
    y: station.y + 22 + row * 52,
  };
}
