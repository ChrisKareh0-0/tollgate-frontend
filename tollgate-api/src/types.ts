export type ClientStatus = 'active' | 'revoked' | 'low_balance'
export type Classification = 'READ' | 'WRITE' | 'DESTRUCTIVE'
export type SecurityEventType = 'blocked' | 'auth_failure' | 'arg_scan'
export type BalanceEventType = 'topup' | 'deduction'
export type Backend = 'filesystem' | 'postgres' | 'shell' | 'web'

export interface Client {
  id: string
  name: string
  key: string
  status: ClientStatus
  balance: number
  dailyBurn: number
  totalCalls: number
  totalCost: number
  lastActivity: string   // ISO string
  createdAt: string      // ISO string
}

export interface ToolUsage {
  tool: string
  backend: Backend
  calls: number
  cost: number
  classification: Classification
  avgLatencyMs: number
}

export interface TimeSeriesPoint {
  time: string
  calls: number
  cost: number
  p50: number
  p95: number
  p99: number
}

export interface BalanceHistory {
  date: string
  balance: number
  event?: BalanceEventType
  amount?: number
}

export interface SecurityEvent {
  id: string
  timestamp: string      // ISO string
  clientId: string
  clientName: string
  tool: string
  classification: Classification
  type: SecurityEventType
  reason: string
  args?: string          // JSON string
}

export interface Tool {
  tool: string
  backend: Backend
  classification: Classification
  blocked: boolean
  callCount: number
}

export interface AnalyticsSummary {
  totalCalls: number
  totalCost: number
  topTool: string
  topToolCalls: number
  avgCostPerCall: number
  topTools: Array<{ tool: string; calls: number; cost: number }>
  clientBreakdown: Array<{ name: string; calls: number; cost: number }>
  timeSeries: TimeSeriesPoint[]
}

export interface LatencySummary {
  p50: number
  p95: number
  p99: number
  slowestTool: string
  slowestToolAvgMs: number
  toolAvgLatencies: Array<{ tool: string; avg: number }>
  timeSeries: TimeSeriesPoint[]
}
