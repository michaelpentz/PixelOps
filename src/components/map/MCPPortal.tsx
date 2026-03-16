import type { MCPServer } from '../../types/station';

interface Props { server: MCPServer; }

export function MCPPortal({ server }: Props) {
  return (
    <div style={{
      position: 'absolute',
      left: server.x, top: server.y,
      width: 52, height: 52,
      borderRadius: '50%',
      border: `2px solid ${server.active ? '#c084fc' : '#2d2640'}`,
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      background: server.active ? '#2d1b47' : '#120f1e',
      boxShadow: server.active ? '0 0 12px #c084fc66' : 'none',
      animation: server.active ? 'pulse 2s infinite' : 'none',
      transition: 'all 0.3s',
      fontSize: 20,
    }}>
      {server.icon}
      <span style={{ fontSize: 8, color: '#9ca3af', marginTop: 2 }}>{server.label}</span>
    </div>
  );
}
