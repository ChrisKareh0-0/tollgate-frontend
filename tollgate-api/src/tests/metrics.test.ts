import { describe, it, expect } from 'vitest'
import request from 'supertest'
import { createApp } from '../app.js'

const app = createApp()
const AUTH = { 'x-admin-key': 'tollgate-admin-secret' }

describe('GET /admin/metrics/summary', () => {
  it('returns 401 without auth', async () => {
    const res = await request(app).get('/admin/metrics/summary')
    expect(res.status).toBe(401)
  })

  it('returns all expected metric fields', async () => {
    const res = await request(app).get('/admin/metrics/summary').set(AUTH)
    expect(res.status).toBe(200)
    expect(res.body).toHaveProperty('tollgate_requests_total')
    expect(res.body).toHaveProperty('tollgate_requests_last_24h')
    expect(res.body).toHaveProperty('tollgate_total_cost')
    expect(res.body).toHaveProperty('tollgate_total_balance')
    expect(res.body).toHaveProperty('tollgate_client_count')
    expect(res.body).toHaveProperty('tollgate_active_clients')
    expect(res.body).toHaveProperty('tollgate_revoked_clients')
    expect(res.body).toHaveProperty('tollgate_low_balance_clients')
    expect(res.body).toHaveProperty('tollgate_auth_failures_total')
    expect(res.body).toHaveProperty('tollgate_blocked_calls_total')
    expect(res.body).toHaveProperty('tollgate_arg_scans_total')
    expect(res.body).toHaveProperty('tollgate_tool_calls')
    expect(res.body).toHaveProperty('ts')
  })

  it('counts add up correctly', async () => {
    const res = await request(app).get('/admin/metrics/summary').set(AUTH)
    const { tollgate_active_clients, tollgate_revoked_clients, tollgate_low_balance_clients, tollgate_client_count } = res.body
    expect(tollgate_active_clients + tollgate_revoked_clients + tollgate_low_balance_clients).toBe(tollgate_client_count)
  })

  it('tool calls is an object with tool names as keys', async () => {
    const res = await request(app).get('/admin/metrics/summary').set(AUTH)
    expect(typeof res.body.tollgate_tool_calls).toBe('object')
    expect(Object.keys(res.body.tollgate_tool_calls).length).toBeGreaterThan(0)
  })

  it('total requests is positive', async () => {
    const res = await request(app).get('/admin/metrics/summary').set(AUTH)
    expect(res.body.tollgate_requests_total).toBeGreaterThan(0)
  })
})

describe('GET /admin/security/auth-failures', () => {
  it('returns 401 without auth', async () => {
    const res = await request(app).get('/admin/security/auth-failures')
    expect(res.status).toBe(401)
  })

  it('returns auth failure data', async () => {
    const res = await request(app).get('/admin/security/auth-failures').set(AUTH)
    expect(res.status).toBe(200)
    expect(res.body).toHaveProperty('total')
    expect(res.body).toHaveProperty('windowHours')
    expect(res.body).toHaveProperty('reasonBreakdown')
    expect(res.body).toHaveProperty('timeSeries')
    expect(res.body).toHaveProperty('bruteForceAlerts')
    expect(res.body).toHaveProperty('revocationHistory')
  })

  it('defaults to 24h window', async () => {
    const res = await request(app).get('/admin/security/auth-failures').set(AUTH)
    expect(res.body.windowHours).toBe(24)
  })

  it('respects hours query param', async () => {
    const res = await request(app).get('/admin/security/auth-failures?hours=48').set(AUTH)
    expect(res.body.windowHours).toBe(48)
  })

  it('timeSeries has time and count fields', async () => {
    const res = await request(app).get('/admin/security/auth-failures').set(AUTH)
    const pt = res.body.timeSeries[0]
    expect(pt).toHaveProperty('time')
    expect(pt).toHaveProperty('count')
  })

  it('reasonBreakdown entries have reason and count', async () => {
    const res = await request(app).get('/admin/security/auth-failures').set(AUTH)
    if (res.body.reasonBreakdown.length > 0) {
      const r = res.body.reasonBreakdown[0]
      expect(r).toHaveProperty('reason')
      expect(r).toHaveProperty('count')
    }
  })
})
