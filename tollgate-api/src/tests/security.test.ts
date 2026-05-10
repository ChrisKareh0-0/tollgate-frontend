import { describe, it, expect } from 'vitest'
import request from 'supertest'
import { createApp } from '../app.js'

const app = createApp()
const AUTH = { 'x-admin-key': 'tollgate-admin-secret' }

describe('GET /security/events', () => {
  it('returns 401 without auth', async () => {
    const res = await request(app).get('/admin/security/events')
    expect(res.status).toBe(401)
  })

  it('returns events with total and events array', async () => {
    const res = await request(app).get('/admin/security/events').set(AUTH)
    expect(res.status).toBe(200)
    expect(res.body).toHaveProperty('total')
    expect(res.body).toHaveProperty('events')
    expect(Array.isArray(res.body.events)).toBe(true)
  })

  it('events are sorted newest first', async () => {
    const res = await request(app).get('/admin/security/events').set(AUTH)
    const events: Array<{ timestamp: string }> = res.body.events
    for (let i = 0; i < events.length - 1; i++) {
      expect(new Date(events[i].timestamp).getTime())
        .toBeGreaterThanOrEqual(new Date(events[i + 1].timestamp).getTime())
    }
  })

  it('each event has required fields', async () => {
    const res = await request(app).get('/admin/security/events').set(AUTH)
    const e = res.body.events[0]
    expect(e).toHaveProperty('id')
    expect(e).toHaveProperty('timestamp')
    expect(e).toHaveProperty('clientId')
    expect(e).toHaveProperty('clientName')
    expect(e).toHaveProperty('tool')
    expect(e).toHaveProperty('classification')
    expect(e).toHaveProperty('type')
    expect(e).toHaveProperty('reason')
  })

  it('filters by type=blocked', async () => {
    const res = await request(app).get('/admin/security/events?type=blocked').set(AUTH)
    expect(res.status).toBe(200)
    expect(res.body.events.every((e: { type: string }) => e.type === 'blocked')).toBe(true)
  })

  it('filters by type=auth_failure', async () => {
    const res = await request(app).get('/admin/security/events?type=auth_failure').set(AUTH)
    expect(res.status).toBe(200)
    expect(res.body.events.every((e: { type: string }) => e.type === 'auth_failure')).toBe(true)
  })

  it('filters by clientId', async () => {
    const res = await request(app).get('/admin/security/events?clientId=c1').set(AUTH)
    expect(res.status).toBe(200)
    expect(res.body.events.every((e: { clientId: string }) => e.clientId === 'c1')).toBe(true)
  })

  it('rejects invalid type filter', async () => {
    const res = await request(app).get('/admin/security/events?type=invalid').set(AUTH)
    expect(res.status).toBe(400)
  })

  it('respects limit param', async () => {
    const res = await request(app).get('/admin/security/events?limit=2').set(AUTH)
    expect(res.status).toBe(200)
    expect(res.body.events.length).toBeLessThanOrEqual(2)
  })
})

describe('GET /security/events/export', () => {
  it('returns CSV content-type', async () => {
    const res = await request(app).get('/admin/security/events/export').set(AUTH)
    expect(res.status).toBe(200)
    expect(res.headers['content-type']).toContain('text/csv')
  })

  it('CSV has header row', async () => {
    const res = await request(app).get('/admin/security/events/export').set(AUTH)
    const firstLine = res.text.split('\n')[0]
    expect(firstLine).toContain('id')
    expect(firstLine).toContain('timestamp')
    expect(firstLine).toContain('clientName')
  })
})

describe('GET /security/tools', () => {
  it('returns tool registry', async () => {
    const res = await request(app).get('/admin/security/tools').set(AUTH)
    expect(res.status).toBe(200)
    expect(Array.isArray(res.body)).toBe(true)
    expect(res.body.length).toBeGreaterThan(0)
  })

  it('each tool has required fields', async () => {
    const res = await request(app).get('/admin/security/tools').set(AUTH)
    const t = res.body[0]
    expect(t).toHaveProperty('tool')
    expect(t).toHaveProperty('backend')
    expect(t).toHaveProperty('classification')
    expect(t).toHaveProperty('blocked')
    expect(t).toHaveProperty('callCount')
  })

  it('filters by classification=DESTRUCTIVE', async () => {
    const res = await request(app).get('/admin/security/tools?classification=DESTRUCTIVE').set(AUTH)
    expect(res.status).toBe(200)
    expect(res.body.every((t: { classification: string }) => t.classification === 'DESTRUCTIVE')).toBe(true)
  })

  it('filters by classification=READ', async () => {
    const res = await request(app).get('/admin/security/tools?classification=READ').set(AUTH)
    expect(res.body.every((t: { classification: string }) => t.classification === 'READ')).toBe(true)
  })
})

describe('GET /security/compliance', () => {
  it('returns compliance data', async () => {
    const res = await request(app).get('/admin/security/compliance').set(AUTH)
    expect(res.status).toBe(200)
    expect(res.body).toHaveProperty('euAiActDate')
    expect(res.body).toHaveProperty('daysUntilDeadline')
    expect(res.body).toHaveProperty('checklistDone')
    expect(res.body).toHaveProperty('checklistTotal')
    expect(res.body).toHaveProperty('checklist')
    expect(res.body).toHaveProperty('auditLog')
  })

  it('euAiActDate is Aug 2 2026', async () => {
    const res = await request(app).get('/admin/security/compliance').set(AUTH)
    expect(res.body.euAiActDate).toContain('2026-08-02')
  })

  it('checklist items have id, label, done', async () => {
    const res = await request(app).get('/admin/security/compliance').set(AUTH)
    const item = res.body.checklist[0]
    expect(item).toHaveProperty('id')
    expect(item).toHaveProperty('label')
    expect(item).toHaveProperty('done')
  })

  it('auditLog is sorted newest first', async () => {
    const res = await request(app).get('/admin/security/compliance').set(AUTH)
    const log: Array<{ timestamp: string }> = res.body.auditLog
    for (let i = 0; i < log.length - 1; i++) {
      expect(new Date(log[i].timestamp).getTime())
        .toBeGreaterThanOrEqual(new Date(log[i + 1].timestamp).getTime())
    }
  })
})

describe('GET /health', () => {
  it('returns ok without auth', async () => {
    const res = await request(app).get('/health')
    expect(res.status).toBe(200)
    expect(res.body.status).toBe('ok')
  })
})
