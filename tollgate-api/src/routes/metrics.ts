import { Router } from 'express'
import { clients, toolUsage, timeSeries, securityEvents } from '../store.js'

export const metricsRouter = Router()

// GET /admin/metrics/summary
// Pre-aggregated metrics — avoids frontend parsing Prometheus text format
metricsRouter.get('/summary', (_req, res) => {
  const allClients = Array.from(clients.values())
  const totalCalls = allClients.reduce((s, c) => s + c.totalCalls, 0)
  const totalCost  = allClients.reduce((s, c) => s + c.totalCost, 0)
  const totalBalance = allClients.reduce((s, c) => s + c.balance, 0)
  const activeClients = allClients.filter(c => c.status === 'active').length
  const revokedClients = allClients.filter(c => c.status === 'revoked').length
  const lowBalanceClients = allClients.filter(c => c.status === 'low_balance').length

  // Auth failure counters from security events
  const authFailures = securityEvents.filter(e => e.type === 'auth_failure').length
  const blockedCalls = securityEvents.filter(e => e.type === 'blocked').length
  const argScans     = securityEvents.filter(e => e.type === 'arg_scan').length

  // Tool call aggregates
  const toolTotals: Record<string, number> = {}
  for (const tools of toolUsage.values()) {
    for (const t of tools) {
      toolTotals[t.tool] = (toolTotals[t.tool] ?? 0) + t.calls
    }
  }

  // Last 24h call count from time series
  const last24h = Array.from(timeSeries.values())
    .map(s => s[s.length - 1]?.calls ?? 0)
    .reduce((a, b) => a + b, 0)

  res.json({
    tollgate_requests_total: totalCalls,
    tollgate_requests_last_24h: last24h,
    tollgate_total_cost: parseFloat(totalCost.toFixed(2)),
    tollgate_total_balance: parseFloat(totalBalance.toFixed(2)),
    tollgate_client_count: allClients.length,
    tollgate_active_clients: activeClients,
    tollgate_revoked_clients: revokedClients,
    tollgate_low_balance_clients: lowBalanceClients,
    tollgate_auth_failures_total: authFailures,
    tollgate_blocked_calls_total: blockedCalls,
    tollgate_arg_scans_total: argScans,
    tollgate_tool_calls: toolTotals,
    ts: new Date().toISOString(),
  })
})
