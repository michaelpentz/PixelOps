import { useState, useEffect, useRef } from 'react';
import { listen, type UnlistenFn } from '@tauri-apps/api/event';
import { invoke } from '@tauri-apps/api/core';
import type { AgentState } from '../types/agent';
import type { AgentEvent, DashboardStats, LogEntry } from '../types/events';


// Shared helper: apply an AgentEvent to the agent-states map
function applyEventToStates(
  prev: Map<string, AgentState>,
  e: AgentEvent,
): Map<string, AgentState> {
  const next = new Map(prev);
  const existing = next.get(e.agentId);
  next.set(e.agentId, {
    agentId: e.agentId,
    model: e.model,
    status: e.status,
    station: e.station,
    boost: e.boost,
    bubble: e.message ?? '',
    tokensTotal: (existing?.tokensTotal ?? 0) + e.tokensUsed,
    xp: existing?.xp ?? 0,
    level: existing?.level ?? 1,
    currentTask: e.toolCall ?? existing?.currentTask ?? null,
  });
  return next;
}

export function useAgentStates(): Map<string, AgentState> {
  const [states, setStates] = useState<Map<string, AgentState>>(new Map());

  useEffect(() => {
    let unlisten: UnlistenFn | null = null;

    const setup = async () => {
      // Seed initial state from backend
      try {
        const initial = await invoke<AgentState[]>('get_agent_states');
        setStates(new Map(initial.map((s) => [s.agentId, s])));
      } catch {
        // backend may not be running yet; continue
      }

      // Listen for live updates from Tauri
      unlisten = await listen<AgentEvent>('agent-event', (event) => {
        setStates((prev) => applyEventToStates(prev, event.payload));
      });
    };

    void setup();

    // Also handle simulation events from the CustomEvent bus
    const simHandler = (e: Event) => {
      const evt = (e as CustomEvent<AgentEvent>).detail;
      setStates((prev) => applyEventToStates(prev, evt));
    };
    const clearHandler = () => setStates(new Map());
    window.addEventListener('sim-agent-event', simHandler);
    window.addEventListener('sim-clear', clearHandler);

    return () => {
      unlisten?.();
      window.removeEventListener('sim-agent-event', simHandler);
      window.removeEventListener('sim-clear', clearHandler);
    };
  }, []);

  return states;
}

// Accumulate stats locally from a single AgentEvent (used by sim mode)
function accumulateStats(prev: DashboardStats, e: AgentEvent): DashboardStats {
  const linesAdded = e.filesChanged.reduce((sum, f) => sum + f.linesAdded, 0);
  const agentsUsed = prev.agentsUsed.includes(e.agentId)
    ? prev.agentsUsed
    : [...prev.agentsUsed, e.agentId];
  const boost = e.boost;
  const boostsUsed =
    boost && !prev.boostsUsed.includes(boost)
      ? [...prev.boostsUsed, boost]
      : prev.boostsUsed;
  const isCommit = e.integration === 'github' && e.bashCommand?.includes('push');
  return {
    ...prev,
    totalTokens: prev.totalTokens + e.tokensUsed,
    totalLinesChanged: prev.totalLinesChanged + linesAdded,
    totalCommits: prev.totalCommits + (isCommit ? 1 : 0),
    agentsUsed,
    boostsUsed,
  };
}

export function useStats(): DashboardStats {
  const [stats, setStats] = useState<DashboardStats>({
    totalTokens: 0,
    totalCommits: 0,
    totalLinesChanged: 0,
    workflowCount: 0,
    agentsUsed: [],
    boostsUsed: [],
  });

  useEffect(() => {
    let unlisten: UnlistenFn | null = null;

    const fetchStats = async () => {
      try {
        const s = await invoke<DashboardStats>('get_stats');
        setStats(s);
      } catch {
        // ignore
      }
    };

    const throttledFetch = () => void fetchStats();

    const setup = async () => {
      await fetchStats();

      unlisten = await listen<AgentEvent>('agent-event', throttledFetch);
    };

    void setup();

    // Accumulate stats from simulation events locally
    const simHandler = (e: Event) => {
      const evt = (e as CustomEvent<AgentEvent>).detail;
      setStats((prev) => accumulateStats(prev, evt));
    };
    window.addEventListener('sim-agent-event', simHandler);

    return () => {
      unlisten?.();
      window.removeEventListener('sim-agent-event', simHandler);
    };
  }, []);

  return stats;
}

export function useLogs(): LogEntry[] {
  const [logs, setLogs] = useState<LogEntry[]>([]);

  useEffect(() => {
    let unlisten: UnlistenFn | null = null;

    const fetchLogs = async () => {
      try {
        const entries = await invoke<LogEntry[]>('get_logs', { count: 100 });
        setLogs(entries);
      } catch {
        // ignore
      }
    };

    const throttledFetch = () => void fetchLogs();

    const setup = async () => {
      await fetchLogs();

      unlisten = await listen<AgentEvent>('agent-event', throttledFetch);
    };

    void setup();

    // Append simulation events to the log buffer (cap at 100)
    const simHandler = (e: Event) => {
      const evt = (e as CustomEvent<AgentEvent>).detail;
      if (!evt.message) return;
      const entry: LogEntry = {
        timestamp: evt.timestamp,
        agentId: evt.agentId,
        message: evt.message,
        level: 'info',
      };
      setLogs((prev) => [...prev.slice(-99), entry]);
    };
    window.addEventListener('sim-agent-event', simHandler);

    return () => {
      unlisten?.();
      window.removeEventListener('sim-agent-event', simHandler);
    };
  }, []);

  return logs;
}

export function useActiveIntegrations(): Set<string> {
  const [integrations, setIntegrations] = useState<Set<string>>(new Set());

  useEffect(() => {
    let unlisten: UnlistenFn | null = null;

    const fetchIntegrations = async () => {
      try {
        const active = await invoke<string[]>('get_active_integrations');
        setIntegrations(new Set(active));
      } catch {
        // ignore
      }
    };

    const throttledFetch = () => void fetchIntegrations();

    const setup = async () => {
      await fetchIntegrations();

      unlisten = await listen<AgentEvent>('agent-event', throttledFetch);
    };

    void setup();

    // Track integrations from simulation events
    const simHandler = (e: Event) => {
      const evt = (e as CustomEvent<AgentEvent>).detail;
      if (!evt.integration) return;
      setIntegrations((prev) => {
        if (prev.has(evt.integration!)) return prev;
        const next = new Set(prev);
        next.add(evt.integration!);
        return next;
      });
    };
    window.addEventListener('sim-agent-event', simHandler);

    return () => {
      unlisten?.();
      window.removeEventListener('sim-agent-event', simHandler);
    };
  }, []);

  return integrations;
}

export function useAgentEvents(onEvent: (event: AgentEvent) => void): void {
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  useEffect(() => {
    let unlisten: UnlistenFn | null = null;

    const setup = async () => {
      unlisten = await listen<AgentEvent>('agent-event', (e) => {
        onEventRef.current(e.payload);
      });
    };

    void setup();

    // Also forward simulation events
    const simHandler = (e: Event) => {
      onEventRef.current((e as CustomEvent<AgentEvent>).detail);
    };
    window.addEventListener('sim-agent-event', simHandler);

    return () => {
      unlisten?.();
      window.removeEventListener('sim-agent-event', simHandler);
    };
  }, []);
}
