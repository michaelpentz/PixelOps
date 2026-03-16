import { useState, useMemo, useRef, useEffect, memo } from 'react';
import type { AgentState, StationId } from '../../types/agent';
import { STATIONS } from '../../data/stations';
import { INTEGRATIONS } from '../../data/integrations';
import { MCP_SERVERS } from '../../data/mcpServers';
import { getSlotPosition } from '../../utils/slotPositions';
import { StationNode } from './Station';
import { IntegrationNode } from './IntegrationNode';
import { MCPPortal } from './MCPPortal';
import { AgentSprite } from '../sprites/AgentSprite';
import { AgentDetail } from './AgentDetail';

interface Props {
  agents: Map<string, AgentState>;
  activeIntegrations: Set<string>;
  activeMCP: Set<string>;
}

const MemoStationNode = memo(StationNode);

// The "design" size of the map canvas (all positions are relative to this)
const CANVAS_W = 500;
const CANVAS_H = 500;

export function WorkshopMap({ agents, activeIntegrations, activeMCP }: Props) {
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  // Compute scale to fit the canvas in the container
  useEffect(() => {
    function updateScale() {
      if (!containerRef.current) return;
      const { clientWidth, clientHeight } = containerRef.current;
      const s = Math.min(clientWidth / CANVAS_W, clientHeight / CANVAS_H, 1.5);
      setScale(Math.max(s, 0.5));
    }
    updateScale();
    const observer = new ResizeObserver(updateScale);
    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const agentPositions = useMemo(() => {
    const stationCounters = new Map<StationId, number>();
    return Array.from(agents.values())
      .filter(state => state.status !== 'idle')
      .map(state => {
        const idx = stationCounters.get(state.station) ?? 0;
        stationCounters.set(state.station, idx + 1);
        const pos = getSlotPosition(state.station, idx);
        return { state, x: pos.x, y: pos.y };
      });
  }, [agents]);

  const flowLines = useMemo(() => {
    const lines: Array<{ x1: number; y1: number; x2: number; y2: number; color: string }> = [];
    agentPositions.forEach(({ state, x, y }) => {
      if (state.status === 'idle') return;
      const station = STATIONS.find(s => s.id === state.station);
      if (station) {
        const sx = station.x + station.width / 2;
        const sy = station.y + station.height / 2;
        if (Math.abs(x + 24 - sx) > 10 || Math.abs(y + 24 - sy) > 10) {
          lines.push({ x1: x + 24, y1: y + 24, x2: sx, y2: sy, color: station.color });
        }
      }
      INTEGRATIONS.filter(i => activeIntegrations.has(i.id)).forEach(integration => {
        lines.push({ x1: x + 24, y1: y + 24, x2: integration.x + 20, y2: integration.y + 20, color: '#c084fc' });
      });
      MCP_SERVERS.filter(m => activeMCP.has(m.id)).forEach(mcp => {
        lines.push({ x1: x + 24, y1: y + 24, x2: mcp.x + 20, y2: mcp.y + 20, color: '#34d399' });
      });
    });
    return lines;
  }, [agentPositions, activeIntegrations, activeMCP]);

  const selectedAgent = selectedAgentId ? agents.get(selectedAgentId) ?? null : null;

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%', height: '100%', background: '#1a1830', overflow: 'hidden' }}>
      {/* Subtle dark floor pattern */}
      <div style={{
        position: 'absolute', inset: 0,
        backgroundImage: 'linear-gradient(45deg, #1e1c36 25%, transparent 25%, transparent 75%, #1e1c36 75%), linear-gradient(45deg, #1e1c36 25%, transparent 25%, transparent 75%, #1e1c36 75%)',
        backgroundSize: '16px 16px',
        backgroundPosition: '0 0, 8px 8px',
        opacity: 0.3,
      }} />

      {/* Scaled canvas — all map content lives inside this */}
      <div style={{
        position: 'relative',
        width: CANVAS_W,
        height: CANVAS_H,
        transform: `scale(${scale})`,
        transformOrigin: 'top left',
        margin: '8px',
      }}>
        {/* SVG flow lines */}
        <svg style={{ position: 'absolute', inset: 0, pointerEvents: 'none', width: CANVAS_W, height: CANVAS_H, overflow: 'visible' }}>
          {flowLines.map((fl, i) => (
            <line key={i}
              x1={fl.x1} y1={fl.y1} x2={fl.x2} y2={fl.y2}
              stroke={fl.color} strokeWidth={2} strokeDasharray="6 4" strokeOpacity={0.65}
              style={{ animation: 'flowDash 0.6s linear infinite' }}
            />
          ))}
        </svg>

        {STATIONS.map(s => <MemoStationNode key={s.id} station={s} />)}
        {INTEGRATIONS.map(i => (
          <IntegrationNode key={i.id} integration={{ ...i, active: activeIntegrations.has(i.id) }} />
        ))}
        {MCP_SERVERS.map(m => (
          <MCPPortal key={m.id} server={{ ...m, active: activeMCP.has(m.id) }} />
        ))}

        {agentPositions.map(({ state, x, y }) => (
          <AgentSprite key={state.agentId} state={state} x={x} y={y}
            onClick={() => setSelectedAgentId(selectedAgentId === state.agentId ? null : state.agentId)}
          />
        ))}
      </div>

      {selectedAgent && (
        <AgentDetail agent={selectedAgent} onClose={() => setSelectedAgentId(null)} />
      )}
    </div>
  );
}
