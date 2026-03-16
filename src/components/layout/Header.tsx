import { useSimulation } from '../../utils/simulation';

const SPEEDS = [1, 2, 4] as const;

export function Header() {
  const { isRunning, speed, start, stop, setSpeed } = useSimulation();

  return (
    <div style={{
      padding: '8px 16px',
      background: '#1a1625',
      borderBottom: '1px solid #2d2640',
      display: 'flex',
      alignItems: 'center',
      gap: 12,
    }}>
      <span style={{ fontWeight: 700, color: '#c084fc', fontSize: 14 }}>
        ⚙️ Live Op Tech — Agent Workshop
      </span>

      {/* Spacer */}
      <div style={{ flex: 1 }} />

      {/* Speed controls — visible only when simulation is running */}
      {isRunning && (
        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
          <span style={{ fontSize: 11, color: '#9ca3af', marginRight: 2 }}>Speed:</span>
          {SPEEDS.map((s) => (
            <button
              key={s}
              onClick={() => setSpeed(s)}
              style={{
                padding: '2px 8px',
                fontSize: 11,
                fontWeight: speed === s ? 700 : 400,
                background: speed === s ? '#7c3aed' : '#2d2640',
                color: speed === s ? '#fff' : '#9ca3af',
                border: `1px solid ${speed === s ? '#9333ea' : '#3d3550'}`,
                borderRadius: 4,
                cursor: 'pointer',
              }}
            >
              {s}x
            </button>
          ))}
        </div>
      )}

      {/* Demo toggle button */}
      <button
        onClick={isRunning ? stop : start}
        style={{
          padding: '4px 12px',
          fontSize: 12,
          fontWeight: 600,
          background: isRunning ? '#7f1d1d' : '#1e3a5f',
          color: isRunning ? '#fca5a5' : '#93c5fd',
          border: `1px solid ${isRunning ? '#ef4444' : '#3b82f6'}`,
          borderRadius: 6,
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          boxShadow: isRunning ? '0 0 8px #ef444444' : 'none',
          transition: 'all 0.2s ease',
        }}
      >
        <span style={{ fontSize: 10 }}>{isRunning ? '■' : '▶'}</span>
        {isRunning ? 'Stop Demo' : 'Demo'}
      </button>
    </div>
  );
}
