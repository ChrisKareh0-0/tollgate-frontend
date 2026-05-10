import { Router } from 'express'
import { toolUsage, timeSeries } from '../store.js'
import type { LatencySummary } from '../types.js'

export const latencyRouter = Router()

// GET /latency
latencyRouter.get('/', (_req, res) => {
  // Aggregate tool latencies across all clients
  const toolMap: Record<string, number[]> = {}
  for (const tools of toolUsage.values()) {
    for (const t of tools) {
      if (!toolMap[t.tool]) toolMap[t.tool] = []
      toolMap[t.tool].push(t.avgLatencyMs)
    }
  }
  const toolAvgLatencies = Object.entries(toolMap)
    .map(([tool, vals]) => ({ tool, avg: Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) }))
    .sort((a, b) => b.avg - a.avg)

  // Use prod-backend-svc (c1) for the percentile time series — highest volume
  const c1series = (timeSeries.get('c1') ?? []).slice(-14)
  const p50 = c1series.length ? Math.round(c1series.reduce((s, p) => s + p.p50, 0) / c1series.length) : 0
  const p95 = c1series.length ? Math.round(c1series.reduce((s, p) => s + p.p95, 0) / c1series.length) : 0
  const p99 = c1series.length ? Math.round(c1series.reduce((s, p) => s + p.p99, 0) / c1series.length) : 0

  const summary: LatencySummary = {
    p50,
    p95,
    p99,
    slowestTool: toolAvgLatencies[0]?.tool ?? '—',
    slowestToolAvgMs: toolAvgLatencies[0]?.avg ?? 0,
    toolAvgLatencies,
    timeSeries: c1series,
  }

  res.json(summary)
})
