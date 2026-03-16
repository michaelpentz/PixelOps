import type { AgentModel, AgentStatus, BoostMode, StationId } from './agent';

export interface FileChange {
  path: string;
  linesAdded: number;
  language: string;
}

export interface AgentEvent {
  timestamp: string;
  agentId: string;
  model: AgentModel;
  status: AgentStatus;
  station: StationId;
  boost: BoostMode | null;
  message: string | null;
  toolCall: string | null;
  filesChanged: FileChange[];
  bashCommand: string | null;
  integration: string | null;
  mcpServer: string | null;
  tokensUsed: number;
  skillActive: string | null;
  extensionActive: string | null;
}

export interface LogEntry {
  timestamp: string;
  agentId: string;
  message: string;
  level: 'info' | 'warning' | 'error';
}

export interface WorkflowEvent {
  id: string;
  startedAt: string;
  completedAt: string | null;
  agentIds: string[];
}

export interface DashboardStats {
  totalTokens: number;
  totalCommits: number;
  totalLinesChanged: number;
  workflowCount: number;
  agentsUsed: string[];
  boostsUsed: string[];
}
