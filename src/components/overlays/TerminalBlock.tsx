interface Props { command: string | null; }

export function TerminalBlock({ command }: Props) {
  if (!command) return null;
  return (
    <div style={{
      position: 'absolute', bottom: 12, left: 12, right: 12,
      background: '#0f0d1a', border: '1px solid #2d2640', borderRadius: 4,
      padding: '4px 8px', fontSize: 10, color: '#34d399', fontFamily: 'monospace',
      overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
      zIndex: 15,
    }}>
      $ {command}<span style={{ animation: 'blink 1s step-start infinite' }}>▌</span>
    </div>
  );
}
