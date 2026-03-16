import type { Integration } from '../types/station';

export const INTEGRATIONS: Integration[] = [
  { id: 'github',     label: 'GitHub',     icon: '🐙', x: 385, y: 20,  active: false },
  { id: 'gitlab',     label: 'GitLab',     icon: '🦊', x: 385, y: 90,  active: false },
  { id: 'jira',       label: 'Jira',       icon: '🎯', x: 385, y: 160, active: false },
  { id: 'confluence', label: 'Confluence', icon: '📖', x: 385, y: 230, active: false },
  { id: 'slack',      label: 'Slack',      icon: '💬', x: 385, y: 300, active: false },
];
