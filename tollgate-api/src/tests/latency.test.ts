import { describe, it, expect } from 'vitest'
import request from 'supertest'
import { createApp } from '../app.js'

const app = createApp()
const AUTH = { 'x-admin-key': 'tollgate-admin-secret' }

describe('GET /latency', () => {
  it('returns 401 without auth', async () => {
    const res = await request(app).get('/admin/latency')
    expect(res.status).toBe(401)
  })

  it('returns latency summary', async () => {
    const res = await request(app).get('/admin/latency').set(AUTH)
    expect(res.status).toBe(200)
    expect(res.body).toHaveProperty('p50')
    expect(res.body).toHaveProperty('p95')
    expect(res.body).toHaveProperty('p99')
    expect(res.body).toHaveProperty('slowestTool')
    expect(res.body).toHaveProperty('slowestToolAvgMs')
    expect(res.body).toHaveProperty('toolAvgLatencies')
    expect(res.body).toHaveProperty('timeSeries')
  })

  it('p50 <= p95 <= p99', async () => {
    const res = await request(app).get('/admin/latency').set(AUTH)
    expect(res.body.p50).toBeLessThanOrEqual(res.body.p95)
    expect(res.body.p95).toBeLessThanOrEqual(res.body.p99)
  })

  it('toolAvgLatencies is sorted by avg descending', async () => {
    const res = await request(app).get('/admin/latency').set(AUTH)
    const tools: Array<{ avg: number }> = res.body.toolAvgLatencies
    for (let i = 0; i < tools.length - 1; i++) {
      expect(tools[i].avg).toBeGreaterThanOrEqual(tools[i + 1].avg)
    }
  })

  it('slowestTool matches first toolAvgLatencies entry', async () => {
    const res = await request(app).get('/admin/latency').set(AUTH)
    expect(res.body.slowestTool).toBe(res.body.toolAvgLatencies[0].tool)
  })

  it('timeSeries has at most 14 points with correct shape', async () => {
    const res = await request(app).get('/admin/latency').set(AUTH)
    expect(res.body.timeSeries.length).toBeLessThanOrEqual(14)
    const pt = res.body.timeSeries[0]
    expect(pt).toHaveProperty('p50')
    expect(pt).toHaveProperty('p95')
    expect(pt).toHaveProperty('p99')
  })
})
