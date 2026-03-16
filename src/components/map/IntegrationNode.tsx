import type { Integration } from '../../types/station';

interface Props { integration: Integration; }

export function IntegrationNode({ integration }: Props) {
  return (
    <div style={{
      position: 'absolute',
      left: integration.x, top: integration.y,
      width: 48, height: 48,
      border: `2px solid ${integration.active ? '#60a5fa' : '#2d2640'}`,
      borderRadius: 4,
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      background: integration.active ? '#1e3a5f' : '#120f1e',
      transition: 'all 0.3s',
      fontSize: 20,
    }}>
      {integration.icon}
      <span style={{ fontSize: 8, color: '#9ca3af', marginTop: 2 }}>{integration.label}</span>
    </div>
  );
}
