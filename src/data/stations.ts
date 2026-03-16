import type { Station } from '../types/station';

const W = 180;
const H = 150;

export const STATIONS: Station[] = [
  { id: 'command',          label: 'Command',    x: 0,   y: 0,   width: W, height: H, color: '#c084fc' },
  { id: 'code-bench',       label: 'Code Bench', x: W,   y: 0,   width: W, height: H, color: '#60a5fa' },
  { id: 'test-lab',         label: 'Test Lab',   x: 0,   y: H,   width: W, height: H, color: '#34d399' },
  { id: 'research-station', label: 'Research',   x: W,   y: H,   width: W, height: H, color: '#f59e0b' },
  { id: 'terminal',         label: 'Terminal',   x: 0,   y: H*2, width: W, height: H, color: '#fb923c' },
  { id: 'deploy-dock',      label: 'Deploy Dock',x: W,   y: H*2, width: W, height: H, color: '#f87171' },
];
