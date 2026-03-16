import { useEffect, useRef, useState, memo } from 'react';
import type { AgentState } from '../../types/agent';
import { BoostAccessory } from './BoostAccessory';
import { EffortRing } from './EffortRing';
import { ContextBadge } from './ContextBadge';
import { SpeechBubble } from './SpeechBubble';
import { NamePlate } from './NamePlate';
import { RobotBody } from './RobotBody';
import { findAgent } from '../../data/agents';

interface Props {
  state: AgentState;
  x: number;
  y: number;
  onClick?: () => void;
}

const STATUS_COLORS: Record<string, string> = {
  idle: '#4b5563', thinking: '#a855f7', coding: '#60a5fa',
  delegating: '#f59e0b', bash: '#34d399', reviewing: '#f87171',
};

const WORKING_STATUSES = new Set(['coding', 'bash', 'reviewing']);

export const AgentSprite = memo(function AgentSprite({ state, x, y, onClick }: Props) {
  const agent = findAgent(state.agentId, state.model);
  const borderColor = STATUS_COLORS[state.status] ?? '#4b5563';
  const isActive = state.status !== 'idle';
  const agentColor = agent?.color ?? '#4b5563';

  // Detect position changes → walk animation for 1.2s
  const [isWalking, setIsWalking] = useState(false);
  const prevPos = useRef({ x, y });
  const walkTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (prevPos.current.x !== x || prevPos.current.y !== y) {
      setIsWalking(true);
      if (walkTimer.current) clearTimeout(walkTimer.current);
      walkTimer.current = setTimeout(() => setIsWalking(false), 1200);
    }
    prevPos.current = { x, y };
  }, [x, y]);

  // Eye blink
  const containerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let mounted = true;
    function blink() {
      if (!mounted || !containerRef.current) return;
      const eyes = containerRef.current.querySelectorAll('.robot-eye');
      eyes.forEach(e => { (e as SVGElement).setAttribute('height', '0.3'); });
      setTimeout(() => {
        if (!mounted) return;
        eyes.forEach(e => { (e as SVGElement).setAttribute('height', '1'); });
        setTimeout(blink, 3000 + Math.random() * 4000);
      }, 120);
    }
    setTimeout(blink, 2000 + Math.random() * 3000);
    return () => { mounted = false; };
  }, []);

  const isWorking = WORKING_STATUSES.has(state.status);

  return (
    <div
      onClick={onClick}
      ref={containerRef}
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: 48,
        height: 58,
        cursor: 'pointer',
        transition: 'left 1.2s ease-in-out, top 1.2s ease-in-out',
        zIndex: 10 + Math.round(y),
      }}
    >
      <EffortRing boost={state.boost} />
      <BoostAccessory boost={state.boost} />
      <ContextBadge boost={state.boost} />

      <div style={{
        position: 'relative',
        filter: isActive ? `drop-shadow(0 0 4px ${borderColor}66)` : 'none',
      }}>
        <RobotBody
          color={agentColor}
          isMoving={isWalking}
          isWorking={isWorking && !isWalking}
        />
      </div>

      {state.bubble && <SpeechBubble text={state.bubble} />}
      <NamePlate name={agent?.name ?? state.agentId} level={state.level} boost={state.boost} />
    </div>
  );
});
