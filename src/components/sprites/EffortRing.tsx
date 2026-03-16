import type { BoostMode } from '../../types/agent';
import { BOOST_CONFIGS } from '../../data/boosts';

interface Props { boost: BoostMode | null; }

export function EffortRing({ boost }: Props) {
  if (!boost) return null;
  const config = BOOST_CONFIGS.find(b => b.mode === boost);
  if (!config?.ringColor) return null;

  const isDouble = boost === 'reasoning-xhigh';

  return (
    <>
      <div style={{
        position: 'absolute', inset: -4,
        borderRadius: 12,
        border: `2px solid ${config.ringColor}`,
        boxShadow: `0 0 8px ${config.ringColor}88`,
        pointerEvents: 'none',
      }} />
      {isDouble && (
        <div style={{
          position: 'absolute', inset: -8,
          borderRadius: 14,
          border: `2px solid ${config.ringColor}66`,
          pointerEvents: 'none',
          animation: 'ringPulse 2s ease-in-out infinite',
        }} />
      )}
      {config.ringLabel && (
        <span style={{
          position: 'absolute', top: -8, right: -8,
          background: config.ringColor, color: '#000',
          fontSize: 8, fontWeight: 800, borderRadius: 3, padding: '0 3px',
        }}>
          {config.ringLabel}
        </span>
      )}
    </>
  );
}
