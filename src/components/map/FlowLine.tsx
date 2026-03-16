interface Props {
  x1: number; y1: number;
  x2: number; y2: number;
  active?: boolean;
  color?: string;
}

export function FlowLine({ x1, y1, x2, y2, active = false, color = '#c084fc' }: Props) {
  if (!active) return null;
  return (
    <svg style={{ position: 'absolute', inset: 0, pointerEvents: 'none', width: '100%', height: '100%', overflow: 'visible' }}>
      <line
        x1={x1} y1={y1}
        x2={x2} y2={y2}
        stroke={color}
        strokeWidth={2}
        strokeDasharray="6 4"
        strokeOpacity={0.7}
        style={{ animation: 'flowDash 0.6s linear infinite' }}
      />
    </svg>
  );
}
