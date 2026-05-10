import { describe, it, expect } from 'vitest'
import request from 'supertest'
import { createApp } from '../app.js'

const app = createApp()
const AUTH = { 'x-admin-key': 'tollgate-admin-secret' }

describe('GET /analytics', () => {
  it('returns 401 without auth', async () => {
    const res = await request(app).get('/admin/analytics')
    expect(res.status).toBe(401)
  })

  it('returns analytics summary', async () => {
    const res = await request(app).get('/admin/analytics').set(AUTH)
    expect(res.status).toBe(200)
    expect(res.body).toHaveProperty('totalCalls')
    expect(res.body).toHaveProperty('totalCost')
    expect(res.body).toHaveProperty('topTool')
    expect(res.body).toHaveProperty('topToolCalls')
    expect(res.body).toHaveProperty('avgCostPerCall')
    expect(res.body).toHaveProperty('topTools')
    expect(res.body).toHaveProperty('clientBreakdown')
    expect(res.body).toHaveProperty('timeSeries')
  })

  it('totalCalls is a positive number', async () => {
    const res = await request(app).get('/admin/analytics').set(AUTH)
    expect(res.body.totalCalls).toBeGreaterThan(0)
  })

  it('topTools is sorted by cost descending', async () => {
    const res = await request(app).get('/admin/analytics').set(AUTH)
    const tools: Array<{ cost: number }> = res.body.topTools
    for (let i = 0; i < tools.length - 1; i++) {
      expect(tools[i].cost).toBeGreaterThanOrEqual(tools[i + 1].cost)
    }
  })

  it('clientBreakdown has name, calls, cost per entry', async () => {
    const res = await request(app).get('/admin/analytics').set(AUTH)
    const entry = res.body.clientBreakdown[0]
    expect(entry).toHaveProperty('name')
    expect(entry).toHaveProperty('calls')
    expect(entry).toHaveProperty('cost')
  })

  it('timeSeries has at most 14 points', async () => {
    const res = await request(app).get('/admin/analytics').set(AUTH)
    expect(res.body.timeSeries.length).toBeLessThanOrEqual(14)
  })

  it('timeSeries points have required fields', async () => {
    const res = await request(app).get('/admin/analytics').set(AUTH)
    const pt = res.body.timeSeries[0]
    expect(pt).toHaveProperty('time')
    expect(pt).toHaveProperty('calls')
    expect(pt).toHaveProperty('cost')
  })
})
