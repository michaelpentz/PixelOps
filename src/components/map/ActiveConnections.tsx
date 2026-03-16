import { INTEGRATIONS } from '../../data/integrations';
import { MCP_SERVERS } from '../../data/mcpServers';
import { SKILLS } from '../../data/skills';

interface Props {
  activeIntegrations: Set<string>;
  activeMCP: Set<string>;
  activeSkills: Set<string>;
}

export function ActiveConnections({ activeIntegrations, activeMCP, activeSkills }: Props) {
  const activeInts = INTEGRATIONS.filter(i => activeIntegrations.has(i.id));
  const activeMcps = MCP_SERVERS.filter(m => activeMCP.has(m.id));
  const activeSkillItems = SKILLS.filter(s => activeSkills.has(s.id));

  const hasAny = activeInts.length > 0 || activeMcps.length > 0 || activeSkillItems.length > 0;
  if (!hasAny) return null;

  return (
    <div style={{
      position: 'absolute',
      top: 8,
      right: 8,
      display: 'flex',
      flexDirection: 'column',
      gap: 4,
      zIndex: 50,
      pointerEvents: 'none',
    }}>
      {/* Section: Integrations */}
      {activeInts.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span style={{ fontSize: 7, color: '#60a5fa', fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase' }}>
            Integrations
          </span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
            {activeInts.map(i => (
              <Badge key={i.id} icon={i.icon} label={i.label} color="#60a5fa" />
            ))}
          </div>
        </div>
      )}

      {/* Section: MCP Servers */}
      {activeMcps.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span style={{ fontSize: 7, color: '#c084fc', fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase' }}>
            MCP Servers
          </span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
            {activeMcps.map(m => (
              <Badge key={m.id} icon={m.icon} label={m.label} color="#c084fc" />
            ))}
          </div>
        </div>
      )}

      {/* Section: Skills */}
      {activeSkillItems.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span style={{ fontSize: 7, color: '#34d399', fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase' }}>
            Skills
          </span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
            {activeSkillItems.map(s => (
              <Badge key={s.id} icon={s.icon} label={s.label} color="#34d399" />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Badge({ icon, label, color }: { icon: string; label: string; color: string }) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: 3,
      background: '#0c0a14dd',
      border: `1px solid ${color}44`,
      borderRadius: 4,
      padding: '2px 5px',
      fontSize: 9,
      color: '#d1d5db',
      boxShadow: `0 0 6px ${color}33`,
    }}>
      <span style={{ fontSize: 11 }}>{icon}</span>
      <span>{label}</span>
      <span style={{
        width: 4, height: 4,
        borderRadius: '50%',
        background: color,
        boxShadow: `0 0 4px ${color}`,
      }} />
    </div>
  );
}
