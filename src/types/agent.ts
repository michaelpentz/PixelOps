export type Provider = 'claude' | 'codex' | 'gemini';

export type AgentModel =
  // Claude
  | 'opus-4-6' | 'sonnet-4-6' | 'haiku-4-5' | 'sonnet-4-5' | 'opus-4-5'
  // Codex
  | 'gpt-5.4' | 'gpt-5.4-fast' | 'gpt-5.3-codex' | 'gpt-5.2-codex'
  | 'gpt-5.1-codex-max' | 'gpt-5.1-codex-mini' | 'gpt-5-mini'
  // Gemini
  | 'gemini-3.1-pro' | 'gemini-3.1-flash-lite' | 'gemini-3.0-pro'
  | 'gemini-3.0-flash' | 'gemini-2.5-flash';

export type BoostMode =
  // Claude
  | 'extended-thinking' | 'effort-low' | 'effort-medium' | 'effort-high'
  | 'context-1m' | 'opus-plan'
  // Codex
  | 'reasoning-none' | 'reasoning-low' | 'reasoning-medium'
  | 'reasoning-high' | 'reasoning-xhigh'
  // Gemini
  | 'thinking-minimal' | 'thinking-low' | 'thinking-medium'
  | 'thinking-high' | 'deep-think';

export type AgentStatus = 'idle' | 'thinking' | 'coding' | 'delegating' | 'bash' | 'reviewing';

export type StationId = 'command' | 'code-bench' | 'test-lab' | 'research-station' | 'terminal' | 'deploy-dock';

export interface Agent {
  id: string;
  name: string;
  model: AgentModel;
  provider: Provider;
  color: string;
  homeStation: StationId;
  sprite: string; // emoji or asset path
}

export interface AgentState {
  agentId: string;
  model: AgentModel;
  status: AgentStatus;
  station: StationId;
  boost: BoostMode | null;
  bubble: string;
  tokensTotal: number;
  xp: number;
  level: number;
  currentTask: string | null;
}
