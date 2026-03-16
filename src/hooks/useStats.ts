import { useState } from 'react';
import type { DashboardStats } from '../types/events';

export interface Achievement {
  id: string;
  icon: string;
  name: string;
  desc: string;
  unlocked: boolean;
}

const ACHIEVEMENTS = [
  { id: 'first',      icon: '🌟', name: 'First Steps',  desc: 'Complete 1 workflow',   req: 1,      type: 'workflows'   },
  { id: 'five',       icon: '🔥', name: 'On Fire',      desc: 'Complete 5 workflows',  req: 5,      type: 'workflows'   },
  { id: 'ten',        icon: '⭐', name: 'Superstar',    desc: 'Complete 10 workflows', req: 10,     type: 'workflows'   },
  { id: 'tokens10k',  icon: '🧠', name: 'Big Thinker',  desc: 'Use 10,000 tokens',     req: 10000,  type: 'tokens'      },
  { id: 'tokens100k', icon: '🚀', name: 'Rocket Brain', desc: 'Use 100,000 tokens',    req: 100000, type: 'tokens'      },
  { id: 'commits5',   icon: '🐙', name: 'Git Guru',     desc: 'Push 5 commits',        req: 5,      type: 'commits'     },
  { id: 'commits20',  icon: '⬡',  name: 'Push Master',  desc: 'Push 20 commits',       req: 20,     type: 'commits'     },
  { id: 'allAgents',  icon: '👥', name: 'Full Team',    desc: 'Use all 12 agents',     req: 12,     type: 'agents_used' },
  { id: 'boost5',     icon: '💪', name: 'Power Up',     desc: 'Use 5 different boosts',req: 5,      type: 'boosts_used' },
];

export function useAchievements(_stats: DashboardStats): Achievement[] {
  const [unlocked] = useState<Set<string>>(new Set());
  // TODO: check thresholds on every stats update
  // TODO: persist unlocked set to local JSON file
  // TODO: emit achievement toast on unlock
  return ACHIEVEMENTS.map(a => ({ ...a, unlocked: unlocked.has(a.id) }));
}
