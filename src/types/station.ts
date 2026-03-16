import type { StationId } from './agent';

export interface Station {
  id: StationId;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
}

export interface Integration {
  id: string;
  label: string;
  icon: string;
  x: number;
  y: number;
  active: boolean;
}

export interface MCPServer {
  id: string;
  label: string;
  icon: string;
  x: number;
  y: number;
  active: boolean;
}
