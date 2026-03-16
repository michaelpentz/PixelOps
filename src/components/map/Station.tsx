import type { Station } from '../../types/station';

// Furniture (pixel-agents, MIT)
import deskFront from '../../assets/furniture/desk_front.png';
import pcOn from '../../assets/furniture/pc_on.png';
import chairBack from '../../assets/furniture/chair_back.png';
import bookshelf from '../../assets/furniture/bookshelf.png';
import plant from '../../assets/furniture/plant.png';
import largePlant from '../../assets/furniture/large_plant.png';
import whiteboard from '../../assets/furniture/whiteboard.png';
import coffee from '../../assets/furniture/coffee.png';
import clock from '../../assets/furniture/clock.png';
import cactus from '../../assets/furniture/cactus.png';
import bin from '../../assets/furniture/bin.png';
import doubleBookshelf from '../../assets/furniture/double_bookshelf.png';
import smallPainting from '../../assets/furniture/small_painting.png';

// Floors — each room gets a distinct look
import floor1 from '../../assets/tiles/floor_1.png';
import floor3 from '../../assets/tiles/floor_3.png';
import floor5 from '../../assets/tiles/floor_5.png';
import floor7 from '../../assets/tiles/floor_7.png';
import floor8 from '../../assets/tiles/floor_8.png';

// Wall
import wall0 from '../../assets/tiles/wall_0.png';

interface FurnitureItem {
  src: string;
  x: number;
  y: number;
  w: number;
  h: number;
  z?: number; // z-index for layering
}

interface RoomConfig {
  floor: string;
  furniture: FurnitureItem[];
}

// Each room has a unique floor and furniture layout
const ROOMS: Record<string, RoomConfig> = {
  'command': {
    floor: floor5, // wood planks — warm executive room
    furniture: [
      { src: whiteboard,     x: 30,  y: 8,   w: 52, h: 26 },
      { src: clock,          x: 120, y: 6,   w: 18, h: 22 },
      { src: smallPainting,  x: 96,  y: 8,   w: 24, h: 18 },
      { src: largePlant,     x: 4,   y: 60,  w: 30, h: 56 },
      { src: coffee,         x: 140, y: 100, w: 18, h: 18 },
      { src: plant,          x: 144, y: 36,  w: 26, h: 42 },
    ],
  },
  'code-bench': {
    floor: floor1, // grey carpet — dev area
    furniture: [
      { src: deskFront,  x: 8,   y: 50, w: 60, h: 30 },
      { src: pcOn,       x: 20,  y: 28, w: 22, h: 26 },
      { src: chairBack,  x: 24,  y: 72, w: 16, h: 26, z: 2 },
      { src: deskFront,  x: 82,  y: 50, w: 60, h: 30 },
      { src: pcOn,       x: 94,  y: 28, w: 22, h: 26 },
      { src: chairBack,  x: 98,  y: 72, w: 16, h: 26, z: 2 },
      { src: cactus,     x: 150, y: 70, w: 18, h: 30 },
      { src: bin,        x: 150, y: 108,w: 18, h: 22 },
    ],
  },
  'test-lab': {
    floor: floor3, // square tile — lab feel
    furniture: [
      { src: deskFront,  x: 30,  y: 50, w: 60, h: 30 },
      { src: pcOn,       x: 38,  y: 28, w: 22, h: 26 },
      { src: pcOn,       x: 62,  y: 28, w: 22, h: 26 },
      { src: chairBack,  x: 52,  y: 72, w: 16, h: 26, z: 2 },
      { src: bookshelf,  x: 110, y: 8,  w: 44, h: 26 },
      { src: bin,        x: 4,   y: 100,w: 18, h: 22 },
      { src: plant,      x: 140, y: 60, w: 26, h: 42 },
    ],
  },
  'research-station': {
    floor: floor8, // dark tile — library
    furniture: [
      { src: doubleBookshelf, x: 8,   y: 6,  w: 44, h: 38 },
      { src: doubleBookshelf, x: 58,  y: 6,  w: 44, h: 38 },
      { src: bookshelf,       x: 110, y: 8,  w: 44, h: 26 },
      { src: largePlant,      x: 4,   y: 56, w: 30, h: 56 },
      { src: largePlant,      x: 140, y: 56, w: 30, h: 56 },
      { src: coffee,          x: 78,  y: 100,w: 18, h: 18 },
      { src: smallPainting,   x: 60,  y: 48, w: 24, h: 18 },
    ],
  },
  'terminal': {
    floor: floor1, // grey carpet — ops center
    furniture: [
      { src: deskFront,  x: 8,   y: 50, w: 60, h: 30 },
      { src: pcOn,       x: 16,  y: 28, w: 22, h: 26 },
      { src: pcOn,       x: 38,  y: 28, w: 22, h: 26 },
      { src: chairBack,  x: 28,  y: 72, w: 16, h: 26, z: 2 },
      { src: deskFront,  x: 82,  y: 50, w: 60, h: 30 },
      { src: pcOn,       x: 94,  y: 28, w: 22, h: 26 },
      { src: chairBack,  x: 98,  y: 72, w: 16, h: 26, z: 2 },
      { src: clock,      x: 74,  y: 6,  w: 18, h: 22 },
    ],
  },
  'deploy-dock': {
    floor: floor7, // checkerboard — distinct shipping area
    furniture: [
      { src: whiteboard,  x: 16,  y: 8,  w: 52, h: 26 },
      { src: smallPainting,x: 100,y: 8,  w: 24, h: 18 },
      { src: deskFront,   x: 40,  y: 60, w: 60, h: 30 },
      { src: pcOn,        x: 56,  y: 38, w: 22, h: 26 },
      { src: chairBack,   x: 58,  y: 82, w: 16, h: 26, z: 2 },
      { src: largePlant,  x: 130, y: 50, w: 30, h: 56 },
      { src: bin,         x: 4,   y: 100,w: 18, h: 22 },
    ],
  },
};

const S = 2;
const TILE = 16 * S; // 32px

interface Props { station: Station; }

export function StationNode({ station }: Props) {
  const room = ROOMS[station.id] ?? { floor: floor1, furniture: [] };

  return (
    <div style={{
      position: 'absolute',
      left: station.x,
      top: station.y,
      width: station.width,
      height: station.height,
      overflow: 'hidden',
      imageRendering: 'pixelated',
    }}>
      {/* Floor — tiled background */}
      <div style={{
        position: 'absolute',
        inset: 0,
        backgroundImage: `url(${room.floor})`,
        backgroundSize: `${TILE}px ${TILE}px`,
        backgroundRepeat: 'repeat',
        imageRendering: 'pixelated',
        zIndex: 0,
      }} />

      {/* Wall — top row */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: TILE + 6,
        backgroundImage: `url(${wall0})`,
        backgroundSize: `${TILE}px auto`,
        backgroundRepeat: 'repeat-x',
        backgroundPosition: 'left top',
        imageRendering: 'pixelated',
        zIndex: 1,
      }} />

      {/* Furniture — z-index based on bottom edge Y position for proper depth */}
      {room.furniture.map((item, i) => (
        <img
          key={i}
          src={item.src}
          alt=""
          style={{
            position: 'absolute',
            left: item.x,
            top: item.y,
            width: item.w,
            height: item.h,
            imageRendering: 'pixelated',
            pointerEvents: 'none',
            zIndex: 10 + Math.round(station.y + item.y + item.h),
          }}
        />
      ))}

      {/* Station label */}
      <span style={{
        position: 'absolute',
        bottom: 3,
        left: 5,
        fontSize: 9,
        color: station.color,
        fontWeight: 600,
        opacity: 0.9,
        textShadow: '0 1px 3px #000a',
        zIndex: 998,
      }}>
        {station.label}
      </span>

      {/* Room divider lines */}
      <div style={{
        position: 'absolute',
        inset: 0,
        borderRight: '1px solid #2a2540',
        borderBottom: '1px solid #2a2540',
        pointerEvents: 'none',
        zIndex: 999,
      }} />
    </div>
  );
}
