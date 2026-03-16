import { useEffect, useRef, useState, useCallback } from 'react';
import type { Character } from '../../office/types';
import { TILE_SIZE } from '../../office/types';

export interface AgentInfo {
  engineId: number;
  name: string;
  provider: 'claude' | 'codex' | 'gemini';
  isActive: boolean;
  status?: string;
  currentTask?: string | null;
  model?: string;
  tokensTotal?: number;
}

interface Props {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  getCharacters: () => Character[];
  agentInfoMap: Map<number, AgentInfo>;
  zoom: number;
  panX: number;
  panY: number;
  cols: number;
  rows: number;
}

const PROVIDER_COLORS: Record<string, string> = {
  claude: '#D97757',
  codex: '#10a37f',
  gemini: '#4285f4',
};

interface LabelPos {
  id: number;
  x: number;
  y: number;
  info: AgentInfo;
  providerColor: string;
}

export function AgentLabels({ canvasRef, getCharacters, agentInfoMap, zoom, panX, panY, cols, rows }: Props) {
  const [labels, setLabels] = useState<LabelPos[]>([]);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    function update() {
      const canvas = canvasRef.current;
      if (!canvas) {
        rafRef.current = requestAnimationFrame(update);
        return;
      }

      const dpr = window.devicePixelRatio || 1;
      const canvasW = canvas.width / dpr;
      const canvasH = canvas.height / dpr;
      const mapW = cols * TILE_SIZE * zoom;
      const mapH = rows * TILE_SIZE * zoom;
      const offsetX = Math.floor((canvasW - mapW) / 2) + panX;
      const offsetY = Math.floor((canvasH - mapH) / 2) + panY;

      const characters = getCharacters();
      const newLabels: LabelPos[] = [];

      for (const ch of characters) {
        if (ch.matrixEffect) continue;
        const info = agentInfoMap.get(ch.id);
        if (!info) continue;

        const isSitting = ch.state === 'type';
        const labelYOffset = isSitting ? TILE_SIZE * 0.3 : -TILE_SIZE * 0.2;
        const screenX = (offsetX + ch.x * zoom) / dpr;
        const screenY = (offsetY + (ch.y + labelYOffset) * zoom) / dpr;

        newLabels.push({
          id: ch.id,
          x: screenX,
          y: screenY,
          info,
          providerColor: PROVIDER_COLORS[info.provider] ?? '#9ca3af',
        });
      }

      setLabels(newLabels);
      rafRef.current = requestAnimationFrame(update);
    }

    rafRef.current = requestAnimationFrame(update);
    return () => cancelAnimationFrame(rafRef.current);
  }, [canvasRef, getCharacters, agentInfoMap, zoom, panX, panY, cols, rows]);

  const handleClick = useCallback((id: number) => {
    setExpandedId(prev => prev === id ? null : id);
  }, []);

  return (
    <div style={{
      position: 'absolute',
      inset: 0,
      pointerEvents: 'none',
      zIndex: 40,
      overflow: 'hidden',
    }}>
      {labels.map((label) => {
        const isExpanded = expandedId === label.id;

        return (
          <div key={label.id} style={{
            position: 'absolute',
            left: label.x,
            top: label.y,
            transform: 'translate(-50%, 0)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            pointerEvents: 'auto',
            cursor: 'pointer',
          }}
            onClick={() => handleClick(label.id)}
          >
            {/* Provider line */}
            <span style={{
              fontSize: 7,
              fontWeight: 700,
              color: label.providerColor,
              background: '#0c0a14dd',
              padding: '0 4px',
              borderRadius: '3px 3px 0 0',
              border: `1px solid ${label.providerColor}44`,
              borderBottom: 'none',
              lineHeight: '12px',
              whiteSpace: 'nowrap',
            }}>
              {label.info.isActive && (
                <span style={{
                  display: 'inline-block',
                  width: 4,
                  height: 4,
                  borderRadius: '50%',
                  background: label.providerColor,
                  marginRight: 3,
                  verticalAlign: 'middle',
                }} />
              )}
              {label.info.provider}
            </span>
            {/* Agent name line */}
            <span style={{
              fontSize: 8,
              fontWeight: 600,
              color: '#d1d5db',
              background: '#0c0a14dd',
              padding: '0 4px',
              borderRadius: '0 0 3px 3px',
              border: `1px solid ${label.providerColor}44`,
              borderTop: 'none',
              lineHeight: '13px',
              whiteSpace: 'nowrap',
            }}>
              {label.info.name}
            </span>

            {/* Expanded detail card */}
            {isExpanded && (
              <div style={{
                marginTop: 3,
                background: '#1a1625ee',
                border: `1px solid ${label.providerColor}44`,
                borderRadius: 5,
                padding: '6px 8px',
                fontSize: 9,
                color: '#d1d5db',
                whiteSpace: 'nowrap',
                minWidth: 120,
                boxShadow: '0 4px 12px #000a',
              }}>
                <div style={{ fontWeight: 700, color: label.providerColor, marginBottom: 3 }}>
                  {label.info.name}
                </div>
                {label.info.model && (
                  <div style={{ color: '#9ca3af' }}>Model: {label.info.model}</div>
                )}
                {label.info.status && (
                  <div style={{ color: '#9ca3af' }}>Status: {label.info.status}</div>
                )}
                {label.info.currentTask && (
                  <div style={{ color: '#9ca3af', maxWidth: 200, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                    Task: {label.info.currentTask}
                  </div>
                )}
                {label.info.tokensTotal != null && label.info.tokensTotal > 0 && (
                  <div style={{ color: '#9ca3af' }}>Tokens: {label.info.tokensTotal.toLocaleString()}</div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
