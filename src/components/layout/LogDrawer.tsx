import { useState } from 'react';
import type { LogEntry } from '../../types/events';

interface Props { logs: LogEntry[]; }

export function LogDrawer({ logs }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <div style={{ background: '#0c0a14', borderTop: '1px solid #2d2640', maxHeight: open ? 200 : 28, overflow: 'hidden', transition: 'max-height 0.2s' }}>
      <button onClick={() => setOpen(o => !o)}
        style={{ width: '100%', background: 'none', border: 'none', color: '#9ca3af', fontSize: 11, cursor: 'pointer', padding: '4px 12px', textAlign: 'left' }}>
        {open ? '▼' : '▲'} Log ({logs.length})
      </button>
      {open && (
        <div style={{ padding: '4px 12px', overflowY: 'auto', maxHeight: 170, fontSize: 11, fontFamily: 'monospace' }}>
          {logs.map((l, i) => (
            <div key={i} style={{ color: l.level === 'error' ? '#f87171' : l.level === 'warning' ? '#fb923c' : '#9ca3af', marginBottom: 2 }}>
              [{l.agentId}] {l.message}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
