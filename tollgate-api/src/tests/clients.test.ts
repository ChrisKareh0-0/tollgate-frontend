import { describe, it, expect, beforeEach } from 'vitest'
import request from 'supertest'
import { createApp } from '../app.js'
import { clients, balanceHistory } from '../store.js'

const app = createApp()
const AUTH = { 'x-admin-key': 'tollgate-admin-secret' }

describe('GET /clients', () => {
  it('returns 401 without auth', async () => {
    const res = await request(app).get('/admin/clients')
    expect(res.status).toBe(401)
  })

  it('returns all clients', async () => {
    const res = await request(app).get('/admin/clients').set(AUTH)
    expect(res.status).toBe(200)
    expect(Array.isArray(res.body)).toBe(true)
    expect(res.body.length).toBeGreaterThanOrEqual(5)
  })

  it('each client has required fields', async () => {
    const res = await request(app).get('/admin/clients').set(AUTH)
    const c = res.body[0]
    expect(c).toHaveProperty('id')
    expect(c).toHaveProperty('name')
    expect(c).toHaveProperty('key')
    expect(c).toHaveProperty('status')
    expect(c).toHaveProperty('balance')
    expect(c).toHaveProperty('dailyBurn')
    expect(c).toHaveProperty('totalCalls')
    expect(c).toHaveProperty('totalCost')
    expect(c).toHaveProperty('lastActivity')
    expect(c).toHaveProperty('createdAt')
  })
})

describe('GET /clients/:id', () => {
  it('returns a single client', async () => {
    const res = await request(app).get('/admin/clients/c1').set(AUTH)
    expect(res.status).toBe(200)
    expect(res.body.id).toBe('c1')
    expect(res.body.name).toBe('prod-backend-svc')
  })

  it('returns 404 for unknown id', async () => {
    const res = await request(app).get('/admin/clients/doesnotexist').set(AUTH)
    expect(res.status).toBe(404)
  })
})

describe('GET /clients/:id/tools', () => {
  it('returns tool usage for a client', async () => {
    const res = await request(app).get('/admin/clients/c1/tools').set(AUTH)
    expect(res.status).toBe(200)
    expect(Array.isArray(res.body)).toBe(true)
    expect(res.body.length).toBeGreaterThan(0)
    const t = res.body[0]
    expect(t).toHaveProperty('tool')
    expect(t).toHaveProperty('classification')
    expect(t).toHaveProperty('calls')
    expect(t).toHaveProperty('cost')
    expect(t).toHaveProperty('avgLatencyMs')
  })

  it('returns 404 for unknown client', async () => {
    const res = await request(app).get('/admin/clients/nope/tools').set(AUTH)
    expect(res.status).toBe(404)
  })
})

describe('GET /clients/:id/time-series', () => {
  it('returns time series data', async () => {
    const res = await request(app).get('/admin/clients/c1/time-series').set(AUTH)
    expect(res.status).toBe(200)
    expect(Array.isArray(res.body)).toBe(true)
    expect(res.body.length).toBeGreaterThan(0)
    const p = res.body[0]
    expect(p).toHaveProperty('time')
    expect(p).toHaveProperty('calls')
    expect(p).toHaveProperty('cost')
    expect(p).toHaveProperty('p50')
    expect(p).toHaveProperty('p95')
    expect(p).toHaveProperty('p99')
  })

  it('respects days query param', async () => {
    const res = await request(app).get('/admin/clients/c1/time-series?days=7').set(AUTH)
    expect(res.status).toBe(200)
    expect(res.body.length).toBeLessThanOrEqual(7)
  })
})

describe('GET /clients/:id/balance-history', () => {
  it('returns balance history', async () => {
    const res = await request(app).get('/admin/clients/c1/balance-history').set(AUTH)
    expect(res.status).toBe(200)
    expect(Array.isArray(res.body)).toBe(true)
  })

  it('returns empty array for client with no history', async () => {
    const res = await request(app).get('/admin/clients/c3/balance-history').set(AUTH)
    expect(res.status).toBe(200)
    expect(res.body).toEqual([])
  })
})

describe('POST /clients', () => {
  it('creates a new client', async () => {
    const res = await request(app).post('/admin/clients').set(AUTH).send({ name: 'test-client', initialBalance: 50 })
    expect(res.status).toBe(201)
    expect(res.body.name).toBe('test-client')
    expect(res.body.balance).toBe(50)
    expect(res.body.status).toBe('active')
    expect(res.body.id).toBeTruthy()
    expect(res.body.key).toBeTruthy()
    // cleanup
    clients.delete(res.body.id)
    balanceHistory.delete(res.body.id)
  })

  it('rejects missing name', async () => {
    const res = await request(app).post('/admin/clients').set(AUTH).send({})
    expect(res.status).toBe(400)
  })

  it('creates with zero balance by default', async () => {
    const res = await request(app).post('/admin/clients').set(AUTH).send({ name: 'zero-bal' })
    expect(res.status).toBe(201)
    expect(res.body.balance).toBe(0)
    clients.delete(res.body.id)
    balanceHistory.delete(res.body.id)
  })
})

describe('POST /clients/:id/topup', () => {
  it('tops up a client balance', async () => {
    const before = clients.get('c1')!.balance
    const res = await request(app).post('/admin/clients/c1/topup').set(AUTH).send({ amount: 25 })
    expect(res.status).toBe(200)
    expect(res.body.balance).toBeCloseTo(before + 25, 2)
    // restore
    clients.get('c1')!.balance = before
  })

  it('rejects zero or negative amount', async () => {
    const res = await request(app).post('/admin/clients/c1/topup').set(AUTH).send({ amount: -10 })
    expect(res.status).toBe(400)
  })

  it('rejects topup on revoked client', async () => {
    const res = await request(app).post('/admin/clients/c5/topup').set(AUTH).send({ amount: 20 })
    expect(res.status).toBe(404)
  })

  it('returns 404 for unknown client', async () => {
    const res = await request(app).post('/admin/clients/nope/topup').set(AUTH).send({ amount: 10 })
    expect(res.status).toBe(404)
  })
})

describe('POST /clients/:id/revoke', () => {
  beforeEach(() => {
    // ensure c3 is active before each test
    const c = clients.get('c3')!
    c.status = 'active'
    clients.set('c3', c)
  })

  it('revokes an active client', async () => {
    const res = await request(app).post('/admin/clients/c3/revoke').set(AUTH)
    expect(res.status).toBe(200)
    expect(res.body.status).toBe('revoked')
  })

  it('returns 404 for unknown client', async () => {
    const res = await request(app).post('/admin/clients/nope/revoke').set(AUTH)
    expect(res.status).toBe(404)
  })
})

describe('POST /clients/:id/restore', () => {
  beforeEach(() => {
    const c = clients.get('c5')!
    c.status = 'revoked'
    clients.set('c5', c)
  })

  it('restores a revoked client', async () => {
    const res = await request(app).post('/admin/clients/c5/restore').set(AUTH)
    expect(res.status).toBe(200)
    expect(['active', 'low_balance']).toContain(res.body.status)
  })

  it('returns 404 for unknown client', async () => {
    const res = await request(app).post('/admin/clients/nope/restore').set(AUTH)
    expect(res.status).toBe(404)
  })
})
