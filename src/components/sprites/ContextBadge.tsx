import type { BoostMode } from '../../types/agent';

interface Props { boost: BoostMode | null; }

const BADGE_MAP: Partial<Record<BoostMode, string>> = {
  'context-1m': '📚',
  'opus-plan':  '🔀',
};

export function ContextBadge({ boost }: Props) {
  if (!boost) return null;
  const icon = BADGE_MAP[boost];
  if (!icon) return null;

  return (
    <div style={{
      position: 'absolute', top: 4, right: -16,
      fontSize: 12, zIndex: 10,
    }}>
      {icon}
    </div>
  );
}
