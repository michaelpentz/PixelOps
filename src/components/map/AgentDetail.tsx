import type { AgentState } from '../../types/agent';

interface Props {
  agent: AgentState;
  onClose: () => void;
}

export function AgentDetail({ agent, onClose }: Props) {
  return (
    <div style={{
      position: 'absolute', top: 20, right: 20, width: 220,
      background: '#1a1625', border: '1px solid #2d2640', borderRadius: 8, padding: 12,
      zIndex: 100,
    }}>
      <button onClick={onClose} style={{ float: 'right', background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer' }}>✕</button>
      <div style={{ fontWeight: 700, color: '#c084fc', marginBottom: 4 }}>{agent.agentId}</div>
      <div style={{ fontSize: 11, color: '#9ca3af' }}>
        <div>Model: {agent.model}</div>
        <div>Status: {agent.status}</div>
        <div>Station: {agent.station}</div>
        <div>Level: {agent.level} (XP: {agent.xp})</div>
        <div>Tokens: {agent.tokensTotal.toLocaleString()}</div>
        {agent.boost && <div>Boost: {agent.boost}</div>}
        {agent.currentTask && <div>Task: {agent.currentTask}</div>}
      </div>
    </div>
  );
}
