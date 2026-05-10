import { Router } from 'express'
import { clients, toolUsage, timeSeries } from '../store.js'
import type { AnalyticsSummary } from '../types.js'

export const analyticsRouter = Router()

// GET /analytics
analyticsRouter.get('/', (_req, res) => {
  const allClients = Array.from(clients.values())

  const totalCalls = allClients.reduce((s, c) => s + c.totalCalls, 0)
  const totalCost = allClients.reduce((s, c) => s + c.totalCost, 0)

  // Aggregate tool usage across all clients
  const toolMap: Record<string, { calls: number; cost: number }> = {}
  for (const tools of toolUsage.values()) {
    for (const t of tools) {
      if (!toolMap[t.tool]) toolMap[t.tool] = { calls: 0, cost: 0 }
      toolMap[t.tool].calls += t.calls
      toolMap[t.tool].cost += t.cost
    }
  }
  const topTools = Object.entries(toolMap)
    .map(([tool, v]) => ({ tool, ...v }))
    .sort((a, b) => b.cost - a.cost)
    .slice(0, 6)

  const topTool = topTools[0]

  // Combined time series (last 14 days)
  const combined: Record<string, { time: string; calls: number; cost: number; p50: number; p95: number; p99: number }> = {}
  for (const series of timeSeries.values()) {
    for (const pt of series) {
      if (!combined[pt.time]) combined[pt.time] = { time: pt.time, calls: 0, cost: 0, p50: 0, p95: 0, p99: 0 }
      combined[pt.time].calls += pt.calls
      combined[pt.time].cost += pt.cost
      combined[pt.time].p50 = Math.round((combined[pt.time].p50 + pt.p50) / 2)
      combined[pt.time].p95 = Math.round((combined[pt.time].p95 + pt.p95) / 2)
      combined[pt.time].p99 = Math.round((combined[pt.time].p99 + pt.p99) / 2)
    }
  }
  const combinedSeries = Object.values(combined).slice(-14)

  const summary: AnalyticsSummary = {
    totalCalls,
    totalCost: parseFloat(totalCost.toFixed(2)),
    topTool: topTool?.tool ?? '—',
    topToolCalls: topTool?.calls ?? 0,
    avgCostPerCall: totalCalls > 0 ? parseFloat((totalCost / totalCalls).toFixed(6)) : 0,
    topTools,
    clientBreakdown: allClients.map(c => ({ name: c.name, calls: c.totalCalls, cost: c.totalCost })),
    timeSeries: combinedSeries,
  }

  res.json(summary)
})
