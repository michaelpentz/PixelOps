import type { MCPServer } from '../types/station';

export const MCP_SERVERS: MCPServer[] = [
  { id: 'filesystem', label: 'Filesystem', icon: '📁', x: 385, y: 370, active: false },
  { id: 'browser',    label: 'Browser',    icon: '🌐', x: 435, y: 370, active: false },
  { id: 'database',   label: 'Database',   icon: '🗄️', x: 385, y: 420, active: false },
];
