import type { BoostMode } from '../../types/agent';

interface Props { name: string; level: number; boost: BoostMode | null; }

/** Compact two-letter abbreviations for each boost mode. */
const BOOST_ABBREV: Partial<Record<BoostMode, string>> = {
  'extended-thinking':  'ET',
  'effort-low':         'EL',
  'effort-medium':      'EM',
  'effort-high':        'EH',
  'context-1m':         '1M',
  'opus-plan':          'OP',
  'reasoning-none':     'RN',
  'reasoning-low':      'RL',
  'reasoning-medium':   'RM',
  'reasoning-high':     'RH',
  'reasoning-xhigh':    'XH',
  'thinking-minimal':   'TN',
  'thinking-low':       'TL',
  'thinking-medium':    'TM',
  'thinking-high':      'TH',
  'deep-think':         'DT',
};

/** Truncate a name that is too long to fit below the sprite. */
function truncate(str: string, max = 10): string {
  return str.length > max ? str.slice(0, max - 1) + '…' : str;
}

export function NamePlate({ name, level, boost }: Props) {
  const abbrev = boost ? (BOOST_ABBREV[boost] ?? boost.slice(0, 2).toUpperCase()) : null;

  return (
    <div style={{
      position: 'absolute',
      top: 50,
      left: '50%',
      transform: 'translateX(-50%)',
      textAlign: 'center',
      whiteSpace: 'nowrap',
    }}>
      <div style={{ fontSize: 9, color: '#d1d5db', fontWeight: 600 }}>
        {truncate(name)}
      </div>
      <div style={{ fontSize: 8, color: '#6b7280' }}>
        Lv.{level}{abbrev ? <> · <span style={{ color: '#c084fc', fontWeight: 700 }}>{abbrev}</span></> : null}
      </div>
    </div>
  );
}
