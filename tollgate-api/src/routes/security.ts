import { Router } from 'express'
import { securityEvents, toolRegistry } from '../store.js'
import type { SecurityEventType } from '../types.js'

export const securityRouter = Router()

// GET /security/events
// Query params: type (blocked|auth_failure|arg_scan), clientId, limit, offset
securityRouter.get('/events', (req, res) => {
  const { type, clientId, limit = '100', offset = '0' } = req.query

  let events = [...securityEvents].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  )

  if (type && typeof type === 'string') {
    const validTypes: SecurityEventType[] = ['blocked', 'auth_failure', 'arg_scan']
    if (!validTypes.includes(type as SecurityEventType)) {
      res.status(400).json({ error: `type must be one of: ${validTypes.join(', ')}` })
      return
    }
    events = events.filter(e => e.type === type)
  }

  if (clientId && typeof clientId === 'string') {
    events = events.filter(e => e.clientId === clientId)
  }

  const total = events.length
  const paginated = events.slice(parseInt(offset as string), parseInt(offset as string) + parseInt(limit as string))

  res.json({ total, events: paginated })
})

// GET /security/events/export — returns CSV
securityRouter.get('/events/export', (_req, res) => {
  const rows = [
    ['id', 'timestamp', 'clientId', 'clientName', 'tool', 'type', 'classification', 'reason'],
    ...securityEvents.map(e => [
      e.id, e.timestamp, e.clientId, e.clientName,
      e.tool, e.type, e.classification,
      `"${e.reason.replace(/"/g, '""')}"`,
    ]),
  ]
  res.setHeader('Content-Type', 'text/csv')
  res.setHeader('Content-Disposition', 'attachment; filename="tollgate-security-events.csv"')
  res.send(rows.map(r => r.join(',')).join('\n'))
})

// GET /security/tools
securityRouter.get('/tools', (req, res) => {
  const { classification } = req.query
  let tools = [...toolRegistry]
  if (classification && typeof classification === 'string') {
    tools = tools.filter(t => t.classification === classification.toUpperCase())
  }
  res.json(tools)
})

// GET /security/auth-failures
// Auth failure rate over time, failure reasons, brute force detection
securityRouter.get('/auth-failures', (req, res) => {
  const { hours = '24' } = req.query
  const windowMs = parseInt(hours as string) * 3600000
  const since = Date.now() - windowMs

  const failures = securityEvents.filter(
    e => e.type === 'auth_failure' && new Date(e.timestamp).getTime() >= since
  )

  // Group by reason
  const reasonCounts: Record<string, number> = {}
  for (const f of failures) {
    const key = f.reason.toLowerCase().includes('revoked') ? 'revoked'
      : f.reason.toLowerCase().includes('missing') ? 'missing'
      : 'invalid'
    reasonCounts[key] = (reasonCounts[key] ?? 0) + 1
  }

  // Build hourly time series for the window
  const buckets: Record<string, number> = {}
  for (let h = parseInt(hours as string) - 1; h >= 0; h--) {
    const t = new Date(Date.now() - h * 3600000)
    const label = t.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })
    buckets[label] = 0
  }
  for (const f of failures) {
    const t = new Date(f.timestamp)
    const label = t.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })
    if (label in buckets) buckets[label]++
  }
  const timeSeries = Object.entries(buckets).map(([time, count]) => ({ time, count }))

  // Brute force detection — more than 3 failures from same client in 10 min
  const clientCounts: Record<string, number> = {}
  const tenMinAgo = Date.now() - 600000
  for (const f of securityEvents.filter(e => e.type === 'auth_failure' && new Date(e.timestamp).getTime() >= tenMinAgo)) {
    clientCounts[f.clientId] = (clientCounts[f.clientId] ?? 0) + 1
  }
  const bruteForce = Object.entries(clientCounts)
    .filter(([, n]) => n >= 3)
    .map(([clientId, count]) => ({ clientId, count }))

  // Revocation history — all revocation events
  const revocations = securityEvents
    .filter(e => e.type === 'auth_failure' && e.reason.toLowerCase().includes('revoked'))
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())

  res.json({
    total: failures.length,
    windowHours: parseInt(hours as string),
    reasonBreakdown: Object.entries(reasonCounts).map(([reason, count]) => ({ reason, count })),
    timeSeries,
    bruteForceAlerts: bruteForce,
    revocationHistory: revocations,
  })
})

// GET /security/compliance
securityRouter.get('/compliance', (_req, res) => {
  const EU_AI_ACT_DATE = new Date('2026-08-02')
  const daysLeft = Math.max(0, Math.floor((EU_AI_ACT_DATE.getTime() - Date.now()) / 86400000))

  const checklist = [
    { id: 1, label: 'Audit log persisted to Redis sorted set',          done: false },
    { id: 2, label: 'All DESTRUCTIVE calls require explicit allowlist', done: true  },
    { id: 3, label: 'Argument scanning on dangerous patterns',          done: true  },
    { id: 4, label: 'Auth failure logging with client ID',              done: true  },
    { id: 5, label: 'Data retention policy documented (90d)',           done: false },
    { id: 6, label: 'GET /security/events endpoint shipped',            done: true  },
    { id: 7, label: 'Compliance export endpoint (CSV)',                 done: true  },
    { id: 8, label: 'Shannon remediation complete',                     done: false },
  ]

  res.json({
    euAiActDate: EU_AI_ACT_DATE.toISOString(),
    daysUntilDeadline: daysLeft,
    checklistDone: checklist.filter(c => c.done).length,
    checklistTotal: checklist.length,
    checklist,
    auditLog: securityEvents
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()),
  })
})
