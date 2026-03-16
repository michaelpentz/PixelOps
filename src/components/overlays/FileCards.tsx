import type { FileChange } from '../../types/events';

interface Props { changes: FileChange[]; }

export function FileCards({ changes }: Props) {
  if (!changes.length) return null;
  return (
    <div style={{ position: 'absolute', bottom: 60, left: 12, display: 'flex', gap: 6, flexWrap: 'wrap', maxWidth: 300, zIndex: 15 }}>
      {changes.slice(-5).map((c, i) => (
        <div key={i} style={{
          background: '#1a1625', border: '1px solid #2d2640', borderRadius: 4,
          padding: '2px 6px', fontSize: 9, color: '#34d399',
        }}>
          +{c.linesAdded} {c.path.split('/').pop()}
        </div>
      ))}
    </div>
  );
}
