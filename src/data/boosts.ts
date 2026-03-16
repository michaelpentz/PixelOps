import type { BoostMode } from '../types/agent';

export interface BoostConfig {
  mode: BoostMode;
  label: string;
  accessoryIcon: string;
  accessoryGlow: string;
  ringColor: string | null;
  ringLabel: string | null;
}

export const BOOST_CONFIGS: BoostConfig[] = [
  { mode: 'extended-thinking', label: 'Extended Thinking', accessoryIcon: '🧠', accessoryGlow: '#a855f7', ringColor: null,      ringLabel: null   },
  { mode: 'reasoning-xhigh',   label: 'xHigh Reasoning',  accessoryIcon: '🎓', accessoryGlow: '#eab308', ringColor: '#eab308', ringLabel: 'XH'   },
  { mode: 'deep-think',        label: 'Deep Think',        accessoryIcon: '🌊', accessoryGlow: '#06b6d4', ringColor: null,      ringLabel: null   },
  { mode: 'reasoning-high',    label: 'High Reasoning',    accessoryIcon: '📐', accessoryGlow: '#f97316', ringColor: '#f97316', ringLabel: 'HI'   },
  { mode: 'effort-high',       label: 'Effort High',       accessoryIcon: '📐', accessoryGlow: '#f97316', ringColor: '#f97316', ringLabel: 'HI'   },
  { mode: 'context-1m',        label: '1M Context',        accessoryIcon: '📚', accessoryGlow: '#6366f1', ringColor: null,      ringLabel: null   },
  { mode: 'opus-plan',         label: 'Opus Plan',         accessoryIcon: '🔀', accessoryGlow: '#8b5cf6', ringColor: null,      ringLabel: null   },
];
