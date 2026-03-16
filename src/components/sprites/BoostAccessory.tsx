import type { BoostMode } from '../../types/agent';
import { BOOST_CONFIGS } from '../../data/boosts';

interface Props { boost: BoostMode | null; }

export function BoostAccessory({ boost }: Props) {
  if (!boost) return null;
  const config = BOOST_CONFIGS.find(b => b.mode === boost);
  if (!config?.accessoryIcon) return null;

  return (
    <div style={{
      position: 'absolute', top: -18, left: '50%', transform: 'translateX(-50%)',
      fontSize: 14,
      filter: `drop-shadow(0 0 4px ${config.accessoryGlow})`,
      animation: 'accessoryBob 1.5s ease-in-out infinite alternate',
      zIndex: 10,
    }}>
      {config.accessoryIcon}
    </div>
  );
}
