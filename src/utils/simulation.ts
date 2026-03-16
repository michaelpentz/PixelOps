import { useState, useEffect, useCallback, useRef } from 'react';
import type { AgentEvent, FileChange } from '../types/events';
import type { AgentModel, AgentStatus, BoostMode, StationId } from '../types/agent';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

let _ts = Date.now();
function nextTs(): string {
  _ts += Math.floor(Math.random() * 2000) + 500;
  return new Date(_ts).toISOString();
}

function randTokens(): number {
  return Math.floor(Math.random() * 451) + 50; // 50–500
}

function fileChange(path: string, linesAdded: number, language: string): FileChange {
  return { path, linesAdded, language };
}

// Partial event builder — callers only need to supply the fields they care about;
// the rest are filled with safe defaults.
type PartialEvent = Partial<Omit<AgentEvent, 'timestamp'>> & {
  agentId: string;
  model: AgentModel;
  status: AgentStatus;
  station: StationId;
};

function makeEvent(partial: PartialEvent): AgentEvent {
  return {
    timestamp: nextTs(),
    tokensUsed: randTokens(),
    boost: null,
    message: null,
    filesChanged: [],
    toolCall: null,
    bashCommand: null,
    integration: null,
    mcpServer: null,
    skillActive: null,
    extensionActive: null,
    ...partial,
  };
}

// ---------------------------------------------------------------------------
// Sequence 1 — "Opus Plans a Feature"
// ---------------------------------------------------------------------------
const SEQ_OPUS_PLANS: PartialEvent[] = [
  {
    agentId: 'opus', model: 'opus-4-6' as AgentModel,
    status: 'thinking' as AgentStatus, station: 'command' as StationId,
    boost: 'opus-plan' as BoostMode,
    message: 'Planning architecture for the new auth module…',
  },
  {
    agentId: 'opus', model: 'opus-4-6' as AgentModel,
    status: 'delegating' as AgentStatus, station: 'command' as StationId,
    boost: 'opus-plan' as BoostMode,
    message: 'Delegating implementation to Sonnet.',
    toolCall: 'delegate_task',
  },
  {
    agentId: 'sonnet', model: 'sonnet-4-6' as AgentModel,
    status: 'coding' as AgentStatus, station: 'code-bench' as StationId,
    boost: 'effort-medium' as BoostMode,
    message: 'Implementing JWT auth middleware…',
    filesChanged: [
      fileChange('src/middleware/auth.ts', 84, 'typescript'),
      fileChange('src/utils/jwt.ts', 47, 'typescript'),
    ],
  },
  {
    agentId: 'sonnet', model: 'sonnet-4-6' as AgentModel,
    status: 'coding' as AgentStatus, station: 'test-lab' as StationId,
    boost: null,
    message: 'Writing tests for auth module…',
    filesChanged: [
      fileChange('src/middleware/auth.test.ts', 120, 'typescript'),
    ],
  },
  {
    agentId: 'sonnet', model: 'sonnet-4-6' as AgentModel,
    status: 'idle' as AgentStatus, station: 'code-bench' as StationId,
    boost: null,
    message: 'All tests passing. Auth module complete.',
  },
  {
    agentId: 'opus', model: 'opus-4-6' as AgentModel,
    status: 'reviewing' as AgentStatus, station: 'command' as StationId,
    boost: null,
    message: 'Reviewing completed auth implementation.',
  },
];

// ---------------------------------------------------------------------------
// Sequence 2 — "Codex Heavy Lifting"
// ---------------------------------------------------------------------------
const SEQ_CODEX_LIFTING: PartialEvent[] = [
  {
    agentId: 'opus', model: 'opus-4-6' as AgentModel,
    status: 'bash' as AgentStatus, station: 'terminal' as StationId,
    boost: null,
    message: 'Spinning up Codex for heavy refactor.',
    bashCommand: 'codex run --task "refactor database layer"',
  },
  {
    agentId: 'codex', model: 'gpt-5.3-codex' as AgentModel,
    status: 'thinking' as AgentStatus, station: 'code-bench' as StationId,
    boost: 'reasoning-xhigh' as BoostMode,
    message: 'Analysing entire database layer…',
  },
  {
    agentId: 'codex', model: 'gpt-5.3-codex' as AgentModel,
    status: 'coding' as AgentStatus, station: 'code-bench' as StationId,
    boost: 'reasoning-xhigh' as BoostMode,
    message: 'Refactoring query builder with connection pooling…',
    filesChanged: [
      fileChange('src/db/queryBuilder.ts', 230, 'typescript'),
      fileChange('src/db/pool.ts', 95, 'typescript'),
      fileChange('src/db/migrations/0042_pool.sql', 18, 'sql'),
    ],
  },
  {
    agentId: 'codex', model: 'gpt-5.3-codex' as AgentModel,
    status: 'idle' as AgentStatus, station: 'code-bench' as StationId,
    boost: null,
    message: 'Refactor complete. 3 files updated.',
  },
  {
    agentId: 'opus', model: 'opus-4-6' as AgentModel,
    status: 'reviewing' as AgentStatus, station: 'command' as StationId,
    boost: null,
    message: 'Reviewing Codex database refactor…',
  },
];

// ---------------------------------------------------------------------------
// Sequence 3 — "Gemini Research"
// ---------------------------------------------------------------------------
const SEQ_GEMINI_RESEARCH: PartialEvent[] = [
  {
    agentId: 'opus', model: 'opus-4-6' as AgentModel,
    status: 'delegating' as AgentStatus, station: 'command' as StationId,
    boost: null,
    message: 'Delegating competitive research to Gemini.',
    toolCall: 'delegate_research',
  },
  {
    agentId: 'gemini', model: 'gemini-3.1-pro' as AgentModel,
    status: 'thinking' as AgentStatus, station: 'research-station' as StationId,
    boost: 'deep-think' as BoostMode,
    message: 'Deep-thinking on vector DB landscape…',
  },
  {
    agentId: 'gemini', model: 'gemini-3.1-pro' as AgentModel,
    status: 'thinking' as AgentStatus, station: 'research-station' as StationId,
    boost: 'deep-think' as BoostMode,
    message: 'Synthesising findings across 14 sources…',
    mcpServer: 'brave-search',
  },
  {
    agentId: 'gemini', model: 'gemini-3.1-pro' as AgentModel,
    status: 'idle' as AgentStatus, station: 'research-station' as StationId,
    boost: null,
    message: 'Research complete. Returning summary to Opus.',
  },
  {
    agentId: 'opus', model: 'opus-4-6' as AgentModel,
    status: 'coding' as AgentStatus, station: 'code-bench' as StationId,
    boost: 'effort-high' as BoostMode,
    message: 'Incorporating research into architecture doc…',
    filesChanged: [
      fileChange('docs/architecture/vector-db-decision.md', 210, 'markdown'),
    ],
  },
];

// ---------------------------------------------------------------------------
// Sequence 4 — "Deploy Pipeline"
// ---------------------------------------------------------------------------
const SEQ_DEPLOY_PIPELINE: PartialEvent[] = [
  {
    agentId: 'haiku', model: 'haiku-4-5' as AgentModel,
    status: 'coding' as AgentStatus, station: 'test-lab' as StationId,
    boost: null,
    message: 'Running full test suite before deploy…',
    bashCommand: 'pnpm test --run',
  },
  {
    agentId: 'haiku', model: 'haiku-4-5' as AgentModel,
    status: 'idle' as AgentStatus, station: 'test-lab' as StationId,
    boost: null,
    message: '47 tests passed. 0 failures.',
  },
  {
    agentId: 'sonnet', model: 'sonnet-4-6' as AgentModel,
    status: 'bash' as AgentStatus, station: 'deploy-dock' as StationId,
    boost: null,
    message: 'Pushing to main and triggering CI/CD…',
    bashCommand: 'git push origin main',
    integration: 'github',
  },
  {
    agentId: 'sonnet', model: 'sonnet-4-6' as AgentModel,
    status: 'bash' as AgentStatus, station: 'deploy-dock' as StationId,
    boost: null,
    message: 'GitHub Actions pipeline triggered.',
    integration: 'github',
    skillActive: 'git-push',
  },
  {
    agentId: 'sonnet', model: 'sonnet-4-6' as AgentModel,
    status: 'idle' as AgentStatus, station: 'deploy-dock' as StationId,
    boost: null,
    message: 'Deploy complete. v2.4.1 is live!',
    integration: 'github',
    extensionActive: 'deploy-notifier',
  },
];

// ---------------------------------------------------------------------------
// Sequence 5 — "Full Team Scramble"
// ---------------------------------------------------------------------------
const SEQ_FULL_TEAM: PartialEvent[] = [
  {
    agentId: 'opus', model: 'opus-4-6' as AgentModel,
    status: 'thinking' as AgentStatus, station: 'command' as StationId,
    boost: 'extended-thinking' as BoostMode,
    message: 'Coordinating full-team sprint on new feature…',
  },
  {
    agentId: 'sonnet', model: 'sonnet-4-6' as AgentModel,
    status: 'coding' as AgentStatus, station: 'code-bench' as StationId,
    boost: 'effort-high' as BoostMode,
    message: 'Building React component tree for dashboard…',
    filesChanged: [
      fileChange('src/components/Dashboard.tsx', 180, 'tsx'),
      fileChange('src/components/widgets/MetricCard.tsx', 65, 'tsx'),
    ],
  },
  {
    agentId: 'haiku', model: 'haiku-4-5' as AgentModel,
    status: 'coding' as AgentStatus, station: 'test-lab' as StationId,
    boost: null,
    message: 'Writing snapshot tests for new widgets…',
    filesChanged: [
      fileChange('src/components/__tests__/Dashboard.test.tsx', 95, 'tsx'),
    ],
  },
  {
    agentId: 'gemini', model: 'gemini-3.0-pro' as AgentModel,
    status: 'thinking' as AgentStatus, station: 'research-station' as StationId,
    boost: 'thinking-high' as BoostMode,
    message: 'Identifying UX improvements from analytics data…',
    mcpServer: 'postgres',
  },
  {
    agentId: 'codex', model: 'gpt-5.1-codex-max' as AgentModel,
    status: 'coding' as AgentStatus, station: 'terminal' as StationId,
    boost: 'reasoning-high' as BoostMode,
    message: 'Optimising bundle size — tree-shaking unused imports…',
    bashCommand: 'npx vite build --analyze',
    filesChanged: [
      fileChange('vite.config.ts', 12, 'typescript'),
    ],
  },
  {
    agentId: 'sonnet', model: 'sonnet-4-6' as AgentModel,
    status: 'idle' as AgentStatus, station: 'code-bench' as StationId,
    boost: null,
    message: 'Component tree done. Waiting for design review.',
  },
  {
    agentId: 'haiku', model: 'haiku-4-5' as AgentModel,
    status: 'idle' as AgentStatus, station: 'test-lab' as StationId,
    boost: null,
    message: 'All snapshot tests passing.',
  },
  {
    agentId: 'gemini', model: 'gemini-3.0-pro' as AgentModel,
    status: 'idle' as AgentStatus, station: 'research-station' as StationId,
    boost: null,
    message: 'UX report ready. Key insight: reduce modal depth.',
  },
  {
    agentId: 'codex', model: 'gpt-5.1-codex-max' as AgentModel,
    status: 'idle' as AgentStatus, station: 'terminal' as StationId,
    boost: null,
    message: 'Bundle reduced by 18 kB gzip.',
  },
  {
    agentId: 'opus', model: 'opus-4-6' as AgentModel,
    status: 'reviewing' as AgentStatus, station: 'command' as StationId,
    boost: null,
    message: 'Sprint complete. Merging all branches.',
  },
];

// ---------------------------------------------------------------------------
// All sequences in order
// ---------------------------------------------------------------------------
const ALL_SEQUENCES: PartialEvent[][] = [
  SEQ_OPUS_PLANS,
  SEQ_CODEX_LIFTING,
  SEQ_GEMINI_RESEARCH,
  SEQ_DEPLOY_PIPELINE,
  SEQ_FULL_TEAM,
];

// ---------------------------------------------------------------------------
// SimulationRunner
// ---------------------------------------------------------------------------
export class SimulationRunner {
  private _onEvent: (event: AgentEvent) => void;
  private _speed: number;
  private _running: boolean = false;
  private _timeoutHandle: ReturnType<typeof setTimeout> | null = null;
  private _seqIdx: number = 0;
  private _evtIdx: number = 0;

  constructor(onEvent: (event: AgentEvent) => void, speed: number = 1) {
    this._onEvent = onEvent;
    this._speed = speed;
  }

  get isRunning(): boolean {
    return this._running;
  }

  start(): void {
    if (this._running) return;
    _ts = Date.now();
    this._running = true;
    this._seqIdx = 0;
    this._evtIdx = 0;
    this._scheduleNext();
  }

  stop(): void {
    this._running = false;
    if (this._timeoutHandle !== null) {
      clearTimeout(this._timeoutHandle);
      this._timeoutHandle = null;
    }
    // Tell hooks to clear all sim agents
    window.dispatchEvent(new CustomEvent('sim-clear'));
  }

  setSpeed(speed: number): void {
    this._speed = speed;
  }

  private _scheduleNext(): void {
    if (!this._running) return;

    const sequence = ALL_SEQUENCES[this._seqIdx];
    if (this._evtIdx >= sequence.length) {
      // Move to next sequence (wrap around)
      this._seqIdx = (this._seqIdx + 1) % ALL_SEQUENCES.length;
      this._evtIdx = 0;
      // Slightly longer pause between sequences
      const pauseMs = (2500 + Math.random() * 1500) / this._speed;
      this._timeoutHandle = setTimeout(() => this._scheduleNext(), pauseMs);
      return;
    }

    const partial = sequence[this._evtIdx];
    this._evtIdx++;

    const event = makeEvent(partial);
    this._onEvent(event);

    const delayMs = (1000 + Math.random() * 2000) / this._speed;
    this._timeoutHandle = setTimeout(() => this._scheduleNext(), delayMs);
  }
}

// ---------------------------------------------------------------------------
// useSimulation hook
// ---------------------------------------------------------------------------
export function useSimulation(): {
  isRunning: boolean;
  speed: number;
  start: () => void;
  stop: () => void;
  setSpeed: (s: number) => void;
} {
  const [isRunning, setIsRunning] = useState(false);
  const [speed, setSpeedState] = useState(1);
  const runnerRef = useRef<SimulationRunner | null>(null);

  // Initialise runner once
  useEffect(() => {
    const dispatch = (event: AgentEvent) => {
      window.dispatchEvent(new CustomEvent('sim-agent-event', { detail: event }));
    };
    runnerRef.current = new SimulationRunner(dispatch, 1);

    return () => {
      runnerRef.current?.stop();
    };
  }, []);

  const start = useCallback(() => {
    runnerRef.current?.start();
    setIsRunning(true);
  }, []);

  const stop = useCallback(() => {
    runnerRef.current?.stop();
    setIsRunning(false);
  }, []);

  const setSpeed = useCallback((s: number) => {
    runnerRef.current?.setSpeed(s);
    setSpeedState(s);
  }, []);

  return { isRunning, speed, start, stop, setSpeed };
}
