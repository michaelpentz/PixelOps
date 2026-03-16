import type { Agent, Provider } from '../types/agent';

export const AGENTS: Agent[] = [
  // Claude agents
  { id: 'opus',     name: 'Opus 4.6',    model: 'opus-4-6',        provider: 'claude', color: '#c084fc', homeStation: 'command',          sprite: '🤖' },
  { id: 'sonnet',   name: 'Sonnet 4.6',  model: 'sonnet-4-6',      provider: 'claude', color: '#60a5fa', homeStation: 'code-bench',       sprite: '🤖' },
  { id: 'haiku',    name: 'Haiku 4.5',   model: 'haiku-4-5',       provider: 'claude', color: '#34d399', homeStation: 'terminal',         sprite: '🤖' },
  { id: 'sonnet45', name: 'Sonnet 4.5',  model: 'sonnet-4-5',      provider: 'claude', color: '#818cf8', homeStation: 'code-bench',       sprite: '🤖' },
  { id: 'opus45',   name: 'Opus 4.5',    model: 'opus-4-5',        provider: 'claude', color: '#e879f9', homeStation: 'command',          sprite: '🤖' },
  // Codex agents
  { id: 'codex54',  name: 'Codex 5.4',   model: 'gpt-5.4',         provider: 'codex',  color: '#f59e0b', homeStation: 'code-bench',       sprite: '🤖' },
  { id: 'codex53',  name: 'Codex 5.3',   model: 'gpt-5.3-codex',   provider: 'codex',  color: '#fb923c', homeStation: 'test-lab',         sprite: '🤖' },
  { id: 'codex52',  name: 'Codex 5.2',   model: 'gpt-5.2-codex',   provider: 'codex',  color: '#f87171', homeStation: 'terminal',         sprite: '🤖' },
  { id: 'mini',     name: 'GPT-5 Mini',  model: 'gpt-5-mini',       provider: 'codex',  color: '#94a3b8', homeStation: 'test-lab',         sprite: '🤖' },
  // Gemini agents
  { id: 'gemini31', name: 'Gemini 3.1',  model: 'gemini-3.1-pro',  provider: 'gemini', color: '#4ade80', homeStation: 'research-station', sprite: '🤖' },
  { id: 'gemini30', name: 'Gemini 3.0',  model: 'gemini-3.0-pro',  provider: 'gemini', color: '#2dd4bf', homeStation: 'research-station', sprite: '🤖' },
  { id: 'flash',    name: 'Flash 2.5',   model: 'gemini-2.5-flash', provider: 'gemini', color: '#facc15', homeStation: 'terminal',         sprite: '🤖' },
];

/** Look up agent by ID first, then fall back to matching by model string */
export function findAgent(agentId: string, model?: string): Agent | undefined {
  const byId = AGENTS.find(a => a.id === agentId);
  if (byId) return byId;
  if (model) {
    // Exact match first
    const exact = AGENTS.find(a => a.model === model);
    if (exact) return exact;
    // Fuzzy: check if either contains the other
    return AGENTS.find(a => model.includes(a.model) || a.model.includes(model));
  }
  return undefined;
}

/** Infer provider from a model string even if the agent isn't in the roster */
export function inferProvider(model?: string): Provider {
  if (!model) return 'claude';
  if (model.includes('gpt') || model.includes('codex')) return 'codex';
  if (model.includes('gemini')) return 'gemini';
  return 'claude';
}
