import type { DashboardStats } from '../../types/events';

interface Props { stats: DashboardStats; }

export function StatsBar({ stats }: Props) {
  return (
    <div style={{ display: 'flex', gap: 24, padding: '4px 16px', background: '#120f1e', borderBottom: '1px solid #2d2640', fontSize: 12, color: '#9ca3af' }}>
      <span>🔄 {stats.workflowCount} workflows</span>
      <span>📝 {stats.totalCommits} commits</span>
      <span>📏 {stats.totalLinesChanged} lines</span>
      <span>🧠 {stats.totalTokens.toLocaleString()} tokens</span>
    </div>
  );
}
