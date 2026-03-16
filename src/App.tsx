import './styles/global.css';
import { Component, useState, type ReactNode } from 'react';
import { Header } from './components/layout/Header';
import { StatsBar } from './components/layout/StatsBar';
import { LogDrawer } from './components/layout/LogDrawer';
import { OfficeCanvas } from './components/map/OfficeCanvas';
import { TerminalPanel } from './components/terminal/TerminalPanel';
import { AchievementToast } from './components/overlays/AchievementToast';
import { useAgentStates, useStats, useLogs, useActiveIntegrations, useActiveMCP, useActiveSkills } from './hooks/useAgentEvents';

class ErrorBoundary extends Component<{ children: ReactNode }, { error: string | null }> {
  state = { error: null as string | null };
  static getDerivedStateFromError(e: Error) { return { error: e.message + '\n' + e.stack }; }
  render() {
    if (this.state.error) {
      return (
        <pre style={{ color: '#f87171', background: '#0c0a14', padding: 20, fontSize: 12, whiteSpace: 'pre-wrap', overflow: 'auto', height: '100vh' }}>
          {this.state.error}
        </pre>
      );
    }
    return this.props.children;
  }
}

function Dashboard() {
  const agentStates = useAgentStates();
  const stats = useStats();
  const logs = useLogs();
  const activeIntegrations = useActiveIntegrations();
  const activeMCP = useActiveMCP();
  const activeSkills = useActiveSkills();
  const [terminalOpen, setTerminalOpen] = useState(false);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
      <Header />
      <StatsBar stats={stats} />

      <div style={{ flex: 1, overflow: 'hidden', display: 'flex', position: 'relative' }}>
        {/* Office canvas — always fills available space */}
        <div style={{ flex: 1, overflow: 'hidden' }}>
          <OfficeCanvas
            agents={agentStates}
            activeIntegrations={activeIntegrations}
            activeMCP={activeMCP}
            activeSkills={activeSkills}
          />
        </div>

        {/* Terminal toggle tab — always visible on right edge */}
        <button
          onClick={() => setTerminalOpen(o => !o)}
          style={{
            position: 'absolute',
            right: terminalOpen ? 399 : 0,
            top: '50%',
            transform: 'translateY(-50%)',
            width: 24,
            height: 60,
            background: '#1a1625',
            border: '1px solid #2d2640',
            borderRight: terminalOpen ? 'none' : '1px solid #2d2640',
            borderRadius: terminalOpen ? '4px 0 0 4px' : '4px 0 0 4px',
            color: '#9ca3af',
            fontSize: 11,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 20,
            transition: 'right 0.3s ease',
            writingMode: 'vertical-rl',
            textOrientation: 'mixed',
            letterSpacing: 1,
          }}
        >
          {terminalOpen ? '▶' : '◀'} Terminal
        </button>

        {/* Terminal drawer — slides in/out from right, stays mounted */}
        <div style={{
          width: 400,
          flexShrink: 0,
          overflow: 'hidden',
          borderLeft: '1px solid #2d2640',
          transition: 'margin-right 0.3s ease',
          marginRight: terminalOpen ? 0 : -400,
        }}>
          <TerminalPanel />
        </div>
      </div>

      <LogDrawer logs={logs} />
      <AchievementToast toast={null} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <Dashboard />
    </ErrorBoundary>
  );
}
