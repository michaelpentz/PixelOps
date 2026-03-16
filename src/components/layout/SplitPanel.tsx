import { useRef, useState, useCallback, type ReactNode } from 'react';

interface Props {
  left: ReactNode;
  right: ReactNode;
  defaultSplit?: number;
}

export function SplitPanel({ left, right, defaultSplit = 65 }: Props) {
  const [split, setSplit] = useState(defaultSplit);
  const dragging = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const onMouseDown = useCallback(() => { dragging.current = true; }, []);

  const onMouseMove = useCallback((e: React.MouseEvent) => {
    if (!dragging.current || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const pct = ((e.clientX - rect.left) / rect.width) * 100;
    setSplit(Math.min(Math.max(pct, 20), 80));
  }, []);

  const onMouseUp = useCallback(() => { dragging.current = false; }, []);

  return (
    <div ref={containerRef} onMouseMove={onMouseMove} onMouseUp={onMouseUp}
      style={{ display: 'flex', flex: 1, height: '100%', overflow: 'hidden', userSelect: dragging.current ? 'none' : 'auto' }}>
      <div style={{ width: `${split}%`, minWidth: 300, height: '100%', overflow: 'hidden' }}>{left}</div>
      <div onMouseDown={onMouseDown}
        style={{ width: 4, background: '#2d2640', cursor: 'col-resize', flexShrink: 0, transition: 'background 0.15s' }} />
      <div style={{ flex: 1, minWidth: 300, height: '100%', overflow: 'hidden' }}>{right}</div>
    </div>
  );
}
