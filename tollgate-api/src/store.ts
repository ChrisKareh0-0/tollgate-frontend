/**
 * In-memory store with persistence hooks.
 * Seeded from the same data as the frontend mock so the UI connects immediately.
 * Swap the read/write methods for PostgreSQL/Redis calls when ready.
 */
import { v4 as uuid } from 'uuid'
import type {
  Client, ToolUsage, TimeSeriesPoint,
  BalanceHistory, SecurityEvent, Tool,
} from './types.js'

function genKey(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
  let s = ''
  for (let i = 0; i < 8; i++) s += chars[Math.floor(Math.random() * chars.length)]
  return `tg_sk_••••••••${s.slice(0, 4)}`
}

function genSeries(days: number, baseCalls: number, baseCost: number): TimeSeriesPoint[] {
  const points: TimeSeriesPoint[] = []
  const now = Date.now()
  for (let i = days; i >= 0; i--) {
    const j = 0.7 + Math.random() * 0.6
    points.push({
      time: new Date(now - i * 86400000).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      calls: Math.round(baseCalls * j),
      cost: parseFloat((baseCost * j).toFixed(2)),
      p50: Math.round(40 + Math.random() * 20),
      p95: Math.round(120 + Math.random() * 60),
      p99: Math.round(280 + Math.random() * 120),
    })
  }
  return points
}

// ── Clients ──────────────────────────────────────────────────────────────────

export const clients: Map<string, Client> = new Map([
  ['c1', { id: 'c1', name: 'prod-backend-svc',     key: 'tg_sk_••••••••a3f2', status: 'active',      balance: 142.80, dailyBurn: 8.40, totalCalls: 48291, totalCost: 312.44, lastActivity: new Date(Date.now() - 45000).toISOString(),           createdAt: new Date('2026-01-15').toISOString() }],
  ['c2', { id: 'c2', name: 'staging-agent',        key: 'tg_sk_••••••••b7c1', status: 'active',      balance: 9.20,   dailyBurn: 3.10, totalCalls: 12044, totalCost: 89.22,  lastActivity: new Date(Date.now() - 720000).toISOString(),          createdAt: new Date('2026-02-01').toISOString() }],
  ['c3', { id: 'c3', name: 'ci-pipeline',          key: 'tg_sk_••••••••d4e9', status: 'active',      balance: 55.00,  dailyBurn: 1.20, totalCalls: 7820,  totalCost: 42.10,  lastActivity: new Date(Date.now() - 7200000).toISOString(),         createdAt: new Date('2026-02-20').toISOString() }],
  ['c4', { id: 'c4', name: 'dev-workspace-chris',  key: 'tg_sk_••••••••f1a8', status: 'low_balance', balance: 2.40,   dailyBurn: 4.80, totalCalls: 3102,  totalCost: 28.90,  lastActivity: new Date(Date.now() - 1800000).toISOString(),         createdAt: new Date('2026-03-10').toISOString() }],
  ['c5', { id: 'c5', name: 'external-partner-api', key: 'tg_sk_••••••••c9b3', status: 'revoked',     balance: 0,      dailyBurn: 0,    totalCalls: 1400,  totalCost: 11.20,  lastActivity: new Date(Date.now() - 172800000).toISOString(),        createdAt: new Date('2026-03-28').toISOString() }],
])

// ── Tool usage per client ─────────────────────────────────────────────────────

export const toolUsage: Map<string, ToolUsage[]> = new Map([
  ['c1', [
    { tool: 'read_file',     backend: 'filesystem', calls: 18200, cost: 91.00, classification: 'READ',        avgLatencyMs: 42  },
    { tool: 'list_directory',backend: 'filesystem', calls: 12400, cost: 62.00, classification: 'READ',        avgLatencyMs: 28  },
    { tool: 'write_file',    backend: 'filesystem', calls: 9100,  cost: 91.00, classification: 'WRITE',       avgLatencyMs: 65  },
    { tool: 'execute_query', backend: 'postgres',   calls: 6200,  cost: 62.00, classification: 'READ',        avgLatencyMs: 120 },
    { tool: 'delete_record', backend: 'postgres',   calls: 180,   cost: 3.60,  classification: 'DESTRUCTIVE', avgLatencyMs: 88  },
    { tool: 'bash',          backend: 'shell',      calls: 2211,  cost: 22.11, classification: 'DESTRUCTIVE', avgLatencyMs: 380 },
  ]],
  ['c2', [
    { tool: 'read_file',  backend: 'filesystem', calls: 5100, cost: 25.50, classification: 'READ',        avgLatencyMs: 38  },
    { tool: 'bash',       backend: 'shell',      calls: 3200, cost: 32.00, classification: 'DESTRUCTIVE', avgLatencyMs: 420 },
    { tool: 'write_file', backend: 'filesystem', calls: 2400, cost: 24.00, classification: 'WRITE',       avgLatencyMs: 58  },
    { tool: 'search_web', backend: 'web',        calls: 1344, cost: 6.72,  classification: 'READ',        avgLatencyMs: 890 },
  ]],
  ['c3', [
    { tool: 'execute_query',  backend: 'postgres',   calls: 4200, cost: 21.00, classification: 'READ', avgLatencyMs: 95 },
    { tool: 'list_directory', backend: 'filesystem', calls: 2800, cost: 14.00, classification: 'READ', avgLatencyMs: 22 },
    { tool: 'read_file',      backend: 'filesystem', calls: 820,  cost: 4.10,  classification: 'READ', avgLatencyMs: 35 },
  ]],
  ['c4', [
    { tool: 'bash',          backend: 'shell',      calls: 1200, cost: 12.00, classification: 'DESTRUCTIVE', avgLatencyMs: 510 },
    { tool: 'read_file',     backend: 'filesystem', calls: 980,  cost: 4.90,  classification: 'READ',        avgLatencyMs: 40  },
    { tool: 'write_file',    backend: 'filesystem', calls: 600,  cost: 6.00,  classification: 'WRITE',       avgLatencyMs: 62  },
    { tool: 'delete_record', backend: 'postgres',   calls: 322,  cost: 6.44,  classification: 'DESTRUCTIVE', avgLatencyMs: 91  },
  ]],
  ['c5', [
    { tool: 'bash',          backend: 'shell',    calls: 800, cost: 8.00, classification: 'DESTRUCTIVE', avgLatencyMs: 300 },
    { tool: 'delete_record', backend: 'postgres', calls: 600, cost: 6.00, classification: 'DESTRUCTIVE', avgLatencyMs: 75  },
  ]],
])

// ── Time series ───────────────────────────────────────────────────────────────

export const timeSeries: Map<string, TimeSeriesPoint[]> = new Map([
  ['c1', genSeries(29, 1600, 9.8)],
  ['c2', genSeries(29, 400, 2.9)],
  ['c3', genSeries(29, 260, 1.4)],
  ['c4', genSeries(29, 100, 0.9)],
  ['c5', genSeries(29, 50, 0.4)],
])

// ── Balance history ───────────────────────────────────────────────────────────

export const balanceHistory: Map<string, BalanceHistory[]> = new Map([
  ['c1', [
    { date: 'Apr 10', balance: 80.00, event: 'topup', amount: 100 },
    { date: 'Apr 17', balance: 142.80 },
    { date: 'Apr 24', balance: 110.20 },
    { date: 'May 1',  balance: 78.40 },
    { date: 'May 8',  balance: 142.80, event: 'topup', amount: 100 },
  ]],
  ['c2', [
    { date: 'Apr 10', balance: 50.00 },
    { date: 'Apr 17', balance: 36.40 },
    { date: 'Apr 24', balance: 22.10 },
    { date: 'May 1',  balance: 9.20 },
  ]],
  ['c4', [
    { date: 'Apr 10', balance: 25.00 },
    { date: 'Apr 17', balance: 18.20 },
    { date: 'Apr 24', balance: 9.80 },
    { date: 'May 1',  balance: 2.40 },
  ]],
])

// ── Security events ───────────────────────────────────────────────────────────

export const securityEvents: SecurityEvent[] = [
  { id: 'ev1', timestamp: new Date(Date.now() - 120000).toISOString(),   clientId: 'c1', clientName: 'prod-backend-svc',     tool: 'bash',          classification: 'DESTRUCTIVE', type: 'blocked',      reason: 'DESTRUCTIVE tool requires explicit allowlist',              args: '{"command":"rm -rf /var/data/sessions/*"}' },
  { id: 'ev2', timestamp: new Date(Date.now() - 480000).toISOString(),   clientId: 'c4', clientName: 'dev-workspace-chris',  tool: 'delete_record', classification: 'DESTRUCTIVE', type: 'arg_scan',     reason: 'Argument scan flagged table=users with no WHERE clause',     args: '{"table":"users","where":null}' },
  { id: 'ev3', timestamp: new Date(Date.now() - 900000).toISOString(),   clientId: 'c5', clientName: 'external-partner-api', tool: 'bash',          classification: 'DESTRUCTIVE', type: 'auth_failure', reason: 'API key revoked' },
  { id: 'ev4', timestamp: new Date(Date.now() - 2460000).toISOString(),  clientId: 'c2', clientName: 'staging-agent',        tool: 'bash',          classification: 'DESTRUCTIVE', type: 'blocked',      reason: 'DESTRUCTIVE tool requires explicit allowlist',              args: '{"command":"curl http://internal-metadata/latest/api/token"}' },
  { id: 'ev5', timestamp: new Date(Date.now() - 5400000).toISOString(),  clientId: 'c5', clientName: 'external-partner-api', tool: 'delete_record', classification: 'DESTRUCTIVE', type: 'blocked',      reason: 'Client revoked — all calls blocked',                        args: '{"table":"payments","id":"pay_9x2f"}' },
  { id: 'ev6', timestamp: new Date(Date.now() - 10800000).toISOString(), clientId: 'c4', clientName: 'dev-workspace-chris',  tool: 'bash',          classification: 'DESTRUCTIVE', type: 'blocked',      reason: 'DESTRUCTIVE tool requires explicit allowlist',              args: '{"command":"DROP TABLE IF EXISTS sessions;"}' },
]

// ── Tool registry ─────────────────────────────────────────────────────────────

export const toolRegistry: Tool[] = [
  { tool: 'read_file',      backend: 'filesystem', classification: 'READ',        blocked: false, callCount: 24280 },
  { tool: 'list_directory', backend: 'filesystem', classification: 'READ',        blocked: false, callCount: 15200 },
  { tool: 'write_file',     backend: 'filesystem', classification: 'WRITE',       blocked: false, callCount: 12100 },
  { tool: 'execute_query',  backend: 'postgres',   classification: 'READ',        blocked: false, callCount: 10400 },
  { tool: 'search_web',     backend: 'web',        classification: 'READ',        blocked: false, callCount: 1344  },
  { tool: 'bash',           backend: 'shell',      classification: 'DESTRUCTIVE', blocked: true,  callCount: 6411  },
  { tool: 'delete_record',  backend: 'postgres',   classification: 'DESTRUCTIVE', blocked: true,  callCount: 1102  },
  { tool: 'drop_table',     backend: 'postgres',   classification: 'DESTRUCTIVE', blocked: true,  callCount: 0     },
  { tool: 'write_env',      backend: 'filesystem', classification: 'WRITE',       blocked: false, callCount: 88    },
]

// ── Helpers ───────────────────────────────────────────────────────────────────

export function createClient(name: string, initialBalance = 0): Client {
  const id = uuid()
  const client: Client = {
    id,
    name,
    key: genKey(),
    status: 'active',
    balance: initialBalance,
    dailyBurn: 0,
    totalCalls: 0,
    totalCost: 0,
    lastActivity: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  }
  clients.set(id, client)
  toolUsage.set(id, [])
  timeSeries.set(id, genSeries(29, 0, 0))
  balanceHistory.set(id, initialBalance > 0
    ? [{ date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), balance: initialBalance, event: 'topup', amount: initialBalance }]
    : []
  )
  return client
}

export function topupClient(id: string, amount: number): Client | null {
  const client = clients.get(id)
  if (!client || client.status === 'revoked') return null
  client.balance = parseFloat((client.balance + amount).toFixed(2))
  const hist = balanceHistory.get(id) ?? []
  hist.push({
    date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    balance: client.balance,
    event: 'topup',
    amount,
  })
  balanceHistory.set(id, hist)
  if (client.balance >= 20) client.status = 'active'
  clients.set(id, client)
  return client
}

export function revokeClient(id: string): Client | null {
  const client = clients.get(id)
  if (!client) return null
  client.status = 'revoked'
  clients.set(id, client)
  securityEvents.unshift({
    id: uuid(),
    timestamp: new Date().toISOString(),
    clientId: id,
    clientName: client.name,
    tool: '—',
    classification: 'READ',
    type: 'auth_failure',
    reason: `Client manually revoked`,
  })
  return client
}

export function restoreClient(id: string): Client | null {
  const client = clients.get(id)
  if (!client) return null
  client.status = client.balance < 20 ? 'low_balance' : 'active'
  clients.set(id, client)
  return client
}
