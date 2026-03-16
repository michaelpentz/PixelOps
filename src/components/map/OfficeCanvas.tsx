import { useEffect, useRef, useCallback, useState } from 'react';
import type { AgentState } from '../../types/agent';
import { findAgent, inferProvider } from '../../data/agents';

import { OfficeState } from '../../office/engine/officeState';
import { startGameLoop } from '../../office/engine/gameLoop';
import { renderFrame } from '../../office/engine/renderer';
import type { OfficeLayout } from '../../office/types';
import { AgentLabels, type AgentInfo } from './AgentLabels';
import { ActiveConnections } from './ActiveConnections';

import defaultLayout from '../../assets/default-layout.json';

const TILE_SIZE = 16;
const PALETTE_COUNT = 6;

type AgentIdMap = Map<string, number>;

interface Props {
  agents: Map<string, AgentState>;
  activeIntegrations: Set<string>;
  activeMCP: Set<string>;
  activeSkills: Set<string>;
}

export function OfficeCanvas({ agents, activeIntegrations, activeMCP, activeSkills }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const officeStateRef = useRef<InstanceType<typeof OfficeState> | null>(null);
  const agentIdMapRef = useRef<AgentIdMap>(new Map());
  const nextEngineIdRef = useRef<number>(1);
  const stopLoopRef = useRef<(() => void) | null>(null);

  const zoomRef = useRef<number>(1);
  const panXRef = useRef<number>(0);
  const panYRef = useRef<number>(0);

  // Agent info map for labels overlay
  const [agentInfoMap, setAgentInfoMap] = useState<Map<number, AgentInfo>>(new Map());
  const [zoom, setZoom] = useState(1);

  const layoutRef = useRef<OfficeLayout>(defaultLayout as unknown as OfficeLayout);

  const resolveEngineId = useCallback((agentId: string): number => {
    const map = agentIdMapRef.current;
    if (map.has(agentId)) return map.get(agentId)!;
    const id = nextEngineIdRef.current++;
    map.set(agentId, id);
    return id;
  }, []);

  const syncCanvasSize = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const dpr = window.devicePixelRatio || 1;
    const { clientWidth, clientHeight } = container;

    // Set canvas backing store to match CSS size × device pixel ratio
    const backingW = Math.round(clientWidth * dpr);
    const backingH = Math.round(clientHeight * dpr);
    if (canvas.width !== backingW) canvas.width = backingW;
    if (canvas.height !== backingH) canvas.height = backingH;

    if (officeStateRef.current) {
      const layout = officeStateRef.current.layout as OfficeLayout;
      const mapPxW = layout.cols * TILE_SIZE;
      const mapPxH = layout.rows * TILE_SIZE;
      // Scale map to fit canvas backing store, with small margin
      const z = Math.min(backingW / mapPxW, backingH / mapPxH) * 0.95;
      zoomRef.current = Math.max(1, z);
      setZoom(zoomRef.current);
    }
  }, []);

  // ── Engine init ──
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const layout = layoutRef.current;
    const officeState = new OfficeState(layout) as InstanceType<typeof OfficeState>;
    officeStateRef.current = officeState;

    syncCanvasSize();

    const stop = startGameLoop(canvas, {
      update: (dt: number) => { officeState.update(dt); },
      render: (ctx: CanvasRenderingContext2D) => {
        renderFrame(
          ctx, canvas.width, canvas.height,
          officeState.tileMap, officeState.furniture, officeState.getCharacters(),
          zoomRef.current, panXRef.current, panYRef.current,
          undefined, undefined,
          layout.tileColors, layout.cols, layout.rows,
        );
      },
    });
    stopLoopRef.current = stop;

    const observer = new ResizeObserver(() => syncCanvasSize());
    const container = containerRef.current;
    if (container) observer.observe(container);

    return () => { stop(); observer.disconnect(); };
  }, []);

  // ── Sync agents ──
  useEffect(() => {
    const officeState = officeStateRef.current;
    if (!officeState) return;

    const seenEngineIds = new Set<number>();
    const newInfoMap = new Map<number, AgentInfo>();

    for (const agentState of agents.values()) {
      const engineId = resolveEngineId(agentState.agentId);
      seenEngineIds.add(engineId);

      const isActive = agentState.status !== 'idle';
      const agent = findAgent(agentState.agentId, agentState.model);
      const provider = agent?.provider ?? inferProvider(agentState.model);
      const name = agent?.name ?? friendlyModelName(agentState.model);

      // Build label info
      newInfoMap.set(engineId, {
        engineId, name, provider, isActive,
        status: agentState.status,
        currentTask: agentState.currentTask,
        model: agentState.model,
        tokensTotal: agentState.tokensTotal,
      });

      if (!officeState.characters.has(engineId)) {
        const preferredPalette = (engineId - 1) % PALETTE_COUNT;
        officeState.addAgent(engineId, preferredPalette);
      }

      const ch = officeState.characters.get(engineId);
      if (ch) {
        if (ch.isActive !== isActive) {
          officeState.setAgentActive(engineId, isActive);
        }
        if (isActive) {
          // Prefer the station assigned by the backend (respects agent-specific
          // routing, e.g. Codex → code-bench, Gemini → research), fall back to
          // a status-based default for vanilla Claude subagents.
          const targetStation = agentState.station && agentState.station !== 'command'
            ? agentState.station
            : mapStatusToStation(agentState.status);
          const currentSeat = ch.seatId ? officeState.seats.get(ch.seatId) : null;
          const atCorrectStation = currentSeat && currentSeat.station === targetStation;

          if (ch.state === 'idle') {
            // Agent is idle in engine — send to correct station
            if (!atCorrectStation) {
              officeState.assignSeatInStation(engineId, targetStation);
            } else {
              officeState.sendToSeat(engineId);
            }
          } else if (ch.state === 'type' && !atCorrectStation) {
            // Agent is typing at wrong station — reassign
            officeState.assignSeatInStation(engineId, targetStation);
          }
        }
      }

      const toolName = mapStatusToTool(agentState.status);
      officeState.setAgentTool(engineId, toolName);
    }

    for (const [agentId, engineId] of agentIdMapRef.current) {
      if (!agents.has(agentId) && !seenEngineIds.has(engineId)) {
        officeState.removeAgent(engineId);
        agentIdMapRef.current.delete(agentId);
      }
    }

    setAgentInfoMap(newInfoMap);
  }, [agents, resolveEngineId]);

  const getCharacters = useCallback(() => {
    return officeStateRef.current?.getCharacters() ?? [];
  }, []);

  return (
    <div
      ref={containerRef}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        background: '#0c0a14',
        overflow: 'hidden',
      }}
    >
      <canvas
        ref={canvasRef}
        style={{
          display: 'block',
          width: '100%',
          height: '100%',
          imageRendering: 'pixelated',
        }}
      />
      <AgentLabels
        canvasRef={canvasRef}
        getCharacters={getCharacters}
        agentInfoMap={agentInfoMap}
        zoom={zoom}
        panX={panXRef.current}
        panY={panYRef.current}
        cols={layoutRef.current.cols}
        rows={layoutRef.current.rows}
      />
      <ActiveConnections
        activeIntegrations={activeIntegrations}
        activeMCP={activeMCP}
        activeSkills={activeSkills}
      />
    </div>
  );
}

/** Derive a short friendly name from a model string */
function friendlyModelName(model: string): string {
  if (model.includes('opus-4-6') || model.includes('opus46')) return 'Opus 4.6';
  if (model.includes('sonnet-4-6') || model.includes('sonnet46')) return 'Sonnet 4.6';
  if (model.includes('haiku-4-5') || model.includes('haiku45')) return 'Haiku 4.5';
  if (model.includes('sonnet-4-5') || model.includes('sonnet45')) return 'Sonnet 4.5';
  if (model.includes('opus-4-5') || model.includes('opus45')) return 'Opus 4.5';
  if (model.includes('gpt-5.4')) return 'Codex 5.4';
  if (model.includes('gpt-5.3')) return 'Codex 5.3';
  if (model.includes('gpt-5.2')) return 'Codex 5.2';
  if (model.includes('gpt-5-mini')) return 'GPT-5 Mini';
  if (model.includes('gemini-3.1')) return 'Gemini 3.1';
  if (model.includes('gemini-3.0')) return 'Gemini 3.0';
  if (model.includes('gemini-2.5')) return 'Flash 2.5';
  if (model.includes('opus')) return 'Opus';
  if (model.includes('sonnet')) return 'Sonnet';
  if (model.includes('haiku')) return 'Haiku';
  if (model.includes('claude')) return 'Claude';
  if (model.includes('gpt')) return 'Codex';
  if (model.includes('gemini')) return 'Gemini';
  return 'Agent';
}

/** Map agent status to the station/room they should work in */
function mapStatusToStation(status: AgentState['status']): string {
  switch (status) {
    case 'thinking':    return 'command';
    case 'coding':      return 'code-bench';
    case 'bash':        return 'terminal';
    case 'reviewing':   return 'research';
    case 'delegating':  return 'command';
    case 'idle':
    default:            return 'command';
  }
}

function mapStatusToTool(status: AgentState['status']): string | null {
  switch (status) {
    case 'coding': return 'edit';
    case 'bash': return 'bash';
    case 'thinking': return 'read';
    case 'reviewing': return 'read';
    case 'delegating': return 'task';
    case 'idle': default: return null;
  }
}
