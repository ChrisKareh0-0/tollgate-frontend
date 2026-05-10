import { Router } from 'express'

export const uiRouter = Router()

uiRouter.get('/', (_req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.send(HTML)
})

const HTML = /* html */`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Tollgate · Health &amp; Tests</title>
<style>
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
:root{
  --bg:#08100d;--surface:#121719;--surface-2:#171d20;--surface-3:#20272b;
  --border:#242b2f;--border-2:#303a3f;
  --text:#edf5ed;--muted:#87918a;--dim:#4f5b54;
  --accent:#a7ff35;
  --red:#ff5757;--red-dim:#2a0f0f;
  --green:#19e887;--green-dim:#001a0f;
  --amber:#ffc04d;--amber-dim:#2a1a00;
  --blue:#63d1ff;
  --mono:'JetBrains Mono',ui-monospace,monospace;
  --sans:'Syne',system-ui,sans-serif;
}
html,body{min-height:100%;background:var(--bg);color:var(--text);font-family:var(--sans);-webkit-font-smoothing:antialiased}
button,input{font:inherit;cursor:pointer;border:none;outline:none;background:none;color:inherit}
::-webkit-scrollbar{width:4px;height:4px}
::-webkit-scrollbar-track{background:var(--surface)}
::-webkit-scrollbar-thumb{background:var(--border-2);border-radius:2px}

/* Layout */
.wrap{max-width:780px;margin:0 auto;padding:40px 24px 80px}

/* Header */
.header{display:flex;align-items:center;justify-content:space-between;margin-bottom:36px}
.logo{display:flex;align-items:center;gap:10px}
.logo-mark{width:32px;height:32px;border-radius:7px;display:grid;place-items:center;font-size:11px;font-weight:900;background:var(--accent);color:#000;flex-shrink:0}
.logo-text{font-size:13px;font-weight:700;letter-spacing:.12em;text-transform:uppercase}
.logo-sub{font-size:10px;font-family:var(--mono);color:var(--dim);margin-top:1px}

/* Health strip */
.health-strip{display:flex;align-items:center;gap:10px;padding:12px 18px;border-radius:9px;border:1px solid var(--border);background:var(--surface);margin-bottom:32px;font-size:12px;font-family:var(--mono)}
.health-dot{width:8px;height:8px;border-radius:50%;flex-shrink:0;transition:background .3s}
.health-dot.ok{background:var(--green);animation:pulse 2s ease-in-out infinite}
.health-dot.err{background:var(--red);animation:none}
.health-dot.checking{background:var(--amber);animation:pulse 1s ease-in-out infinite}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.3}}
.health-label{color:var(--text);font-weight:600}
.health-meta{color:var(--dim);margin-left:auto}
.health-ts{color:var(--muted)}

/* Run bar */
.run-bar{display:flex;align-items:center;gap:10px;margin-bottom:20px}
.btn{display:inline-flex;align-items:center;gap:6px;padding:8px 16px;border-radius:7px;font-size:12px;font-weight:700;border:1px solid transparent;cursor:pointer;transition:opacity .14s}
.btn-primary{background:var(--accent);color:#000;border-color:var(--accent)}
.btn-primary:hover{opacity:.88}
.btn-primary:disabled{opacity:.45;cursor:not-allowed}
.btn-ghost{background:var(--surface-2);color:var(--muted);border-color:var(--border);font-weight:600}
.btn-ghost:hover{color:var(--text);border-color:var(--border-2)}

/* Progress */
.progress-track{flex:1;height:4px;background:var(--surface-3);border-radius:2px;overflow:hidden}
.progress-fill{height:100%;background:var(--accent);transition:width .2s ease;border-radius:2px;width:0}

/* Summary row */
.summary{display:flex;gap:18px;font-size:11px;font-family:var(--mono);color:var(--muted);padding:10px 14px;border-radius:7px;background:var(--surface-2);border:1px solid var(--border);margin-bottom:24px}
.summary .pass{color:var(--green)}
.summary .fail{color:var(--red)}
.summary .total{color:var(--muted)}

/* Suites */
.suite{margin-bottom:12px;border:1px solid var(--border);border-radius:9px;overflow:hidden}
.suite-header{display:flex;align-items:center;gap:10px;padding:11px 16px;background:var(--surface-2);cursor:pointer;user-select:none}
.suite-header:hover{background:var(--surface-3)}
.suite-name{font-size:12px;font-weight:700;color:var(--text);flex:1;font-family:var(--mono)}
.suite-counts{font-size:10px;font-family:var(--mono);color:var(--dim)}
.suite-run{font-size:10px;font-family:var(--mono);color:var(--accent);border:1px solid rgba(167,255,53,.3);border-radius:4px;padding:2px 8px;background:transparent;cursor:pointer;transition:background .14s}
.suite-run:hover{background:rgba(167,255,53,.1)}

/* Test rows */
.tests{background:var(--surface)}
.test-row{display:grid;grid-template-columns:20px 1fr auto auto;align-items:start;gap:10px;padding:9px 16px;border-top:1px solid var(--border);font-size:12px}
.test-row:first-child{border-top:none}
.t-icon{width:16px;height:16px;border-radius:50%;display:grid;place-items:center;font-size:9px;font-weight:900;flex-shrink:0;margin-top:1px}
.t-icon.idle{background:var(--surface-3);color:var(--dim)}
.t-icon.running{background:var(--blue-dim,#082232);color:var(--blue);animation:spin .7s linear infinite}
.t-icon.pass{background:var(--green-dim);color:var(--green)}
.t-icon.fail{background:var(--red-dim);color:var(--red)}
@keyframes spin{to{transform:rotate(360deg)}}
.t-name{color:var(--text);line-height:1.4;font-family:var(--mono);font-size:11px}
.t-dur{font-size:10px;font-family:var(--mono);color:var(--dim);white-space:nowrap;padding-top:2px}
.t-run-btn{font-size:10px;font-family:var(--mono);color:var(--muted);border:1px solid var(--border);border-radius:4px;padding:2px 8px;background:transparent;cursor:pointer;white-space:nowrap}
.t-run-btn:hover{color:var(--text);border-color:var(--border-2)}
.t-error{grid-column:2/-1;margin-top:5px;padding:7px 10px;border-radius:5px;background:var(--red-dim);border:1px solid rgba(255,87,87,.2);font-size:10px;font-family:var(--mono);color:var(--red);white-space:pre-wrap;word-break:break-all}
</style>
</head>
<body>
<div class="wrap">

  <!-- Header -->
  <div class="header">
    <div class="logo">
      <div class="logo-mark">TG</div>
      <div>
        <div class="logo-text">Tollgate</div>
        <div class="logo-sub">Health &amp; Tests</div>
      </div>
    </div>
  </div>

  <!-- Health strip -->
  <div class="health-strip">
    <span class="health-dot checking" id="dot"></span>
    <span class="health-label" id="health-label">Checking…</span>
    <span class="health-ts" id="health-ts"></span>
    <span class="health-meta" id="health-meta"></span>
  </div>

  <!-- Run bar -->
  <div class="run-bar">
    <button class="btn btn-primary" id="run-btn" onclick="runAll()">▶ Run All</button>
    <button class="btn btn-ghost" onclick="resetAll()">Reset</button>
    <div class="progress-track"><div class="progress-fill" id="progress"></div></div>
  </div>

  <!-- Summary -->
  <div class="summary" id="summary">
    <span class="total" id="s-total">0 / 0 run</span>
    <span class="pass" id="s-pass">✓ 0 passed</span>
    <span class="fail" id="s-fail" style="display:none">✗ 0 failed</span>
  </div>

  <!-- Suites -->
  <div id="suites"></div>
</div>

<script>
const KEY = 'tollgate-admin-secret'

async function apiFetch(path, opts = {}) {
  const r = await fetch(path, {
    ...opts,
    headers: { 'x-admin-key': KEY, 'Content-Type': 'application/json', ...opts.headers },
  })
  if (!r.ok) {
    const body = await r.json().catch(() => ({}))
    throw new Error(body.error ?? r.statusText)
  }
  return r.json()
}
const get  = p => apiFetch(p)
const post = (p, b) => apiFetch(p, { method: 'POST', body: JSON.stringify(b ?? {}) })

// ── Health ───────────────────────────────────────────────────────────────
async function checkHealth() {
  const dot   = document.getElementById('dot')
  const label = document.getElementById('health-label')
  const ts    = document.getElementById('health-ts')
  const meta  = document.getElementById('health-meta')
  try {
    const d = await fetch('/health').then(r => r.json())
    dot.className   = 'health-dot ok'
    label.textContent = 'API online'
    ts.textContent  = new Date(d.ts).toLocaleTimeString()
    meta.textContent = 'GET /health → 200'
  } catch {
    dot.className   = 'health-dot err'
    label.textContent = 'API offline'
    ts.textContent  = ''
    meta.textContent = ''
  }
}

// ── Test definitions ─────────────────────────────────────────────────────
const SUITES = [
  {
    name: 'GET /health',
    tests: [
      { name: 'returns 200 without auth', run: async () => {
        const r = await fetch('/health')
        if (r.status !== 200) throw new Error('Expected 200, got ' + r.status)
      }},
      { name: 'body has status: ok', run: async () => {
        const d = await fetch('/health').then(r => r.json())
        if (d.status !== 'ok') throw new Error('Expected ok, got ' + d.status)
      }},
      { name: 'body has ts (ISO timestamp)', run: async () => {
        const d = await fetch('/health').then(r => r.json())
        if (!d.ts || isNaN(new Date(d.ts).getTime())) throw new Error('Missing or invalid ts: ' + d.ts)
      }},
    ],
  },
  {
    name: 'Auth middleware',
    tests: [
      { name: 'returns 401 with no key', run: async () => {
        const r = await fetch('/admin/clients')
        if (r.status !== 401) throw new Error('Expected 401, got ' + r.status)
      }},
      { name: 'returns 200 with x-admin-key header', run: async () => {
        const r = await fetch('/admin/clients', { headers: { 'x-admin-key': KEY } })
        if (r.status !== 200) throw new Error('Expected 200, got ' + r.status)
      }},
      { name: 'returns 200 with Authorization: Bearer', run: async () => {
        const r = await fetch('/admin/clients', { headers: { Authorization: 'Bearer ' + KEY } })
        if (r.status !== 200) throw new Error('Expected 200, got ' + r.status)
      }},
      { name: 'returns 401 with wrong key', run: async () => {
        const r = await fetch('/admin/clients', { headers: { 'x-admin-key': 'wrong' } })
        if (r.status !== 401) throw new Error('Expected 401, got ' + r.status)
      }},
    ],
  },
  {
    name: 'GET /admin/clients',
    tests: [
      { name: 'returns array', run: async () => {
        const d = await get('/admin/clients')
        if (!Array.isArray(d)) throw new Error('Expected array')
      }},
      { name: 'has at least 5 seeded clients', run: async () => {
        const d = await get('/admin/clients')
        if (d.length < 5) throw new Error('Expected ≥5, got ' + d.length)
      }},
      { name: 'each client has all required fields', run: async () => {
        const d = await get('/admin/clients')
        for (const f of ['id','name','key','status','balance','dailyBurn','totalCalls','totalCost','lastActivity','createdAt']) {
          if (!(f in d[0])) throw new Error('Missing field: ' + f)
        }
      }},
    ],
  },
  {
    name: 'GET /admin/clients/:id',
    tests: [
      { name: 'returns client c1 with correct name', run: async () => {
        const d = await get('/admin/clients/c1')
        if (d.id !== 'c1') throw new Error('Wrong id: ' + d.id)
        if (d.name !== 'prod-backend-svc') throw new Error('Wrong name: ' + d.name)
      }},
      { name: 'returns 404 for unknown id', run: async () => {
        const r = await fetch('/admin/clients/doesnotexist', { headers: { 'x-admin-key': KEY } })
        if (r.status !== 404) throw new Error('Expected 404, got ' + r.status)
      }},
    ],
  },
  {
    name: 'GET /admin/clients/:id/tools',
    tests: [
      { name: 'returns non-empty array for c1', run: async () => {
        const d = await get('/admin/clients/c1/tools')
        if (!Array.isArray(d) || d.length === 0) throw new Error('Expected non-empty array')
      }},
      { name: 'each entry has tool, backend, calls, cost, classification, avgLatencyMs', run: async () => {
        const d = await get('/admin/clients/c1/tools')
        for (const f of ['tool','backend','calls','cost','classification','avgLatencyMs']) {
          if (!(f in d[0])) throw new Error('Missing field: ' + f)
        }
      }},
      { name: 'returns 404 for unknown client', run: async () => {
        const r = await fetch('/admin/clients/nope/tools', { headers: { 'x-admin-key': KEY } })
        if (r.status !== 404) throw new Error('Expected 404, got ' + r.status)
      }},
    ],
  },
  {
    name: 'GET /admin/clients/:id/time-series',
    tests: [
      { name: 'returns array for c1', run: async () => {
        const d = await get('/admin/clients/c1/time-series')
        if (!Array.isArray(d) || d.length === 0) throw new Error('Expected non-empty array')
      }},
      { name: 'points have time, calls, cost, p50, p95, p99', run: async () => {
        const d = await get('/admin/clients/c1/time-series')
        for (const f of ['time','calls','cost','p50','p95','p99']) {
          if (!(f in d[0])) throw new Error('Missing field: ' + f)
        }
      }},
      { name: '?days=7 returns ≤7 points', run: async () => {
        const d = await get('/admin/clients/c1/time-series?days=7')
        if (d.length > 7) throw new Error('Expected ≤7, got ' + d.length)
      }},
    ],
  },
  {
    name: 'GET /admin/clients/:id/balance-history',
    tests: [
      { name: 'returns array for c1', run: async () => {
        const d = await get('/admin/clients/c1/balance-history')
        if (!Array.isArray(d)) throw new Error('Expected array')
      }},
      { name: 'returns empty array for client with no history (c3)', run: async () => {
        const d = await get('/admin/clients/c3/balance-history')
        if (!Array.isArray(d) || d.length !== 0) throw new Error('Expected []')
      }},
    ],
  },
  {
    name: 'POST /admin/clients',
    tests: [
      { name: 'creates client — returns 201 with correct shape', run: async () => {
        const r = await fetch('/admin/clients', {
          method: 'POST',
          headers: { 'x-admin-key': KEY, 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: 'ui-health-test', initialBalance: 10 }),
        })
        if (r.status !== 201) throw new Error('Expected 201, got ' + r.status)
        const d = await r.json()
        if (d.name !== 'ui-health-test') throw new Error('Wrong name')
        if (d.balance !== 10) throw new Error('Wrong balance: ' + d.balance)
        if (d.status !== 'active') throw new Error('Wrong status: ' + d.status)
        if (!d.id || !d.key) throw new Error('Missing id or key')
      }},
      { name: 'rejects empty body with 400', run: async () => {
        const r = await fetch('/admin/clients', {
          method: 'POST',
          headers: { 'x-admin-key': KEY, 'Content-Type': 'application/json' },
          body: '{}',
        })
        if (r.status !== 400) throw new Error('Expected 400, got ' + r.status)
      }},
    ],
  },
  {
    name: 'POST /admin/clients/:id/topup',
    tests: [
      { name: 'increases client balance', run: async () => {
        const before = (await get('/admin/clients/c1')).balance
        const d = await post('/admin/clients/c1/topup', { amount: 5 })
        if (d.balance <= before) throw new Error('Balance did not increase')
      }},
      { name: 'rejects negative amount with 400', run: async () => {
        const r = await fetch('/admin/clients/c1/topup', {
          method: 'POST',
          headers: { 'x-admin-key': KEY, 'Content-Type': 'application/json' },
          body: JSON.stringify({ amount: -1 }),
        })
        if (r.status !== 400) throw new Error('Expected 400, got ' + r.status)
      }},
      { name: 'returns 404 for unknown client', run: async () => {
        const r = await fetch('/admin/clients/nope/topup', {
          method: 'POST',
          headers: { 'x-admin-key': KEY, 'Content-Type': 'application/json' },
          body: JSON.stringify({ amount: 10 }),
        })
        if (r.status !== 404) throw new Error('Expected 404, got ' + r.status)
      }},
    ],
  },
  {
    name: 'POST /admin/clients/:id/revoke & restore',
    tests: [
      { name: 'revoke sets status to revoked', run: async () => {
        const d = await post('/admin/clients/c3/revoke')
        if (d.status !== 'revoked') throw new Error('Expected revoked, got ' + d.status)
      }},
      { name: 'restore sets status to active or low_balance', run: async () => {
        const d = await post('/admin/clients/c3/restore')
        if (!['active','low_balance'].includes(d.status)) throw new Error('Unexpected status: ' + d.status)
      }},
      { name: 'returns 404 for unknown client on revoke', run: async () => {
        const r = await fetch('/admin/clients/nope/revoke', { method: 'POST', headers: { 'x-admin-key': KEY } })
        if (r.status !== 404) throw new Error('Expected 404, got ' + r.status)
      }},
    ],
  },
  {
    name: 'GET /admin/analytics',
    tests: [
      { name: 'has all required fields', run: async () => {
        const d = await get('/admin/analytics')
        for (const f of ['totalCalls','totalCost','topTool','topToolCalls','avgCostPerCall','topTools','clientBreakdown','timeSeries']) {
          if (!(f in d)) throw new Error('Missing: ' + f)
        }
      }},
      { name: 'totalCalls > 0', run: async () => {
        const d = await get('/admin/analytics')
        if (d.totalCalls <= 0) throw new Error('Expected > 0, got ' + d.totalCalls)
      }},
      { name: 'topTools sorted by cost descending', run: async () => {
        const d = await get('/admin/analytics')
        for (let i = 0; i < d.topTools.length - 1; i++) {
          if (d.topTools[i].cost < d.topTools[i+1].cost) throw new Error('Not sorted at index ' + i)
        }
      }},
      { name: 'timeSeries has ≤14 points with correct shape', run: async () => {
        const d = await get('/admin/analytics')
        if (d.timeSeries.length > 14) throw new Error('Too many points: ' + d.timeSeries.length)
        if (d.timeSeries.length > 0) {
          for (const f of ['time','calls','cost']) {
            if (!(f in d.timeSeries[0])) throw new Error('Missing field: ' + f)
          }
        }
      }},
    ],
  },
  {
    name: 'GET /admin/latency',
    tests: [
      { name: 'has all required fields', run: async () => {
        const d = await get('/admin/latency')
        for (const f of ['p50','p95','p99','slowestTool','slowestToolAvgMs','toolAvgLatencies','timeSeries']) {
          if (!(f in d)) throw new Error('Missing: ' + f)
        }
      }},
      { name: 'p50 ≤ p95 ≤ p99', run: async () => {
        const d = await get('/admin/latency')
        if (d.p50 > d.p95) throw new Error('p50 > p95')
        if (d.p95 > d.p99) throw new Error('p95 > p99')
      }},
      { name: 'toolAvgLatencies sorted by avg descending', run: async () => {
        const d = await get('/admin/latency')
        for (let i = 0; i < d.toolAvgLatencies.length - 1; i++) {
          if (d.toolAvgLatencies[i].avg < d.toolAvgLatencies[i+1].avg) throw new Error('Not sorted at index ' + i)
        }
      }},
      { name: 'timeSeries has ≤14 points with p50/p95/p99', run: async () => {
        const d = await get('/admin/latency')
        if (d.timeSeries.length > 14) throw new Error('Too many points: ' + d.timeSeries.length)
        if (d.timeSeries.length > 0) {
          for (const f of ['p50','p95','p99']) {
            if (!(f in d.timeSeries[0])) throw new Error('Missing: ' + f)
          }
        }
      }},
    ],
  },
  {
    name: 'GET /admin/security/events',
    tests: [
      { name: 'returns total and events array', run: async () => {
        const d = await get('/admin/security/events')
        if (!('total' in d) || !Array.isArray(d.events)) throw new Error('Wrong shape')
      }},
      { name: 'events sorted newest first', run: async () => {
        const d = await get('/admin/security/events')
        for (let i = 0; i < d.events.length - 1; i++) {
          const a = new Date(d.events[i].timestamp).getTime()
          const b = new Date(d.events[i+1].timestamp).getTime()
          if (a < b) throw new Error('Not sorted at index ' + i)
        }
      }},
      { name: 'each event has required fields', run: async () => {
        const d = await get('/admin/security/events')
        if (d.events.length === 0) return
        for (const f of ['id','timestamp','clientId','clientName','tool','classification','type','reason']) {
          if (!(f in d.events[0])) throw new Error('Missing: ' + f)
        }
      }},
      { name: '?type=blocked filters correctly', run: async () => {
        const d = await get('/admin/security/events?type=blocked')
        if (!d.events.every(e => e.type === 'blocked')) throw new Error('Non-blocked event in result')
      }},
      { name: '?type=invalid returns 400', run: async () => {
        const r = await fetch('/admin/security/events?type=invalid', { headers: { 'x-admin-key': KEY } })
        if (r.status !== 400) throw new Error('Expected 400, got ' + r.status)
      }},
      { name: '?limit=2 returns ≤2 events', run: async () => {
        const d = await get('/admin/security/events?limit=2')
        if (d.events.length > 2) throw new Error('Expected ≤2, got ' + d.events.length)
      }},
    ],
  },
  {
    name: 'GET /admin/security/events/export',
    tests: [
      { name: 'returns Content-Type: text/csv', run: async () => {
        const r = await fetch('/admin/security/events/export', { headers: { 'x-admin-key': KEY } })
        if (!r.headers.get('content-type')?.includes('text/csv')) throw new Error('Wrong content-type: ' + r.headers.get('content-type'))
      }},
      { name: 'CSV first line contains id, timestamp, clientName', run: async () => {
        const r = await fetch('/admin/security/events/export', { headers: { 'x-admin-key': KEY } })
        const text = await r.text()
        const first = text.split('\\n')[0]
        for (const col of ['id','timestamp','clientName']) {
          if (!first.includes(col)) throw new Error('Missing column: ' + col)
        }
      }},
    ],
  },
  {
    name: 'GET /admin/security/tools',
    tests: [
      { name: 'returns non-empty array', run: async () => {
        const d = await get('/admin/security/tools')
        if (!Array.isArray(d) || d.length === 0) throw new Error('Expected non-empty array')
      }},
      { name: 'each tool has tool, backend, classification, blocked, callCount', run: async () => {
        const d = await get('/admin/security/tools')
        for (const f of ['tool','backend','classification','blocked','callCount']) {
          if (!(f in d[0])) throw new Error('Missing: ' + f)
        }
      }},
      { name: '?classification=DESTRUCTIVE filters correctly', run: async () => {
        const d = await get('/admin/security/tools?classification=DESTRUCTIVE')
        if (!d.every(t => t.classification === 'DESTRUCTIVE')) throw new Error('Non-DESTRUCTIVE tool in result')
      }},
    ],
  },
  {
    name: 'GET /admin/security/auth-failures',
    tests: [
      { name: 'has all required fields', run: async () => {
        const d = await get('/admin/security/auth-failures')
        for (const f of ['total','windowHours','reasonBreakdown','timeSeries','bruteForceAlerts','revocationHistory']) {
          if (!(f in d)) throw new Error('Missing: ' + f)
        }
      }},
      { name: 'defaults to 24h window', run: async () => {
        const d = await get('/admin/security/auth-failures')
        if (d.windowHours !== 24) throw new Error('Expected 24, got ' + d.windowHours)
      }},
      { name: '?hours=48 sets windowHours to 48', run: async () => {
        const d = await get('/admin/security/auth-failures?hours=48')
        if (d.windowHours !== 48) throw new Error('Expected 48, got ' + d.windowHours)
      }},
      { name: 'timeSeries has time and count fields', run: async () => {
        const d = await get('/admin/security/auth-failures')
        if (d.timeSeries.length > 0) {
          if (!('time' in d.timeSeries[0]) || !('count' in d.timeSeries[0])) throw new Error('Wrong shape')
        }
      }},
    ],
  },
  {
    name: 'GET /admin/security/compliance',
    tests: [
      { name: 'has all required fields', run: async () => {
        const d = await get('/admin/security/compliance')
        for (const f of ['euAiActDate','daysUntilDeadline','checklistDone','checklistTotal','checklist','auditLog']) {
          if (!(f in d)) throw new Error('Missing: ' + f)
        }
      }},
      { name: 'euAiActDate contains 2026-08-02', run: async () => {
        const d = await get('/admin/security/compliance')
        if (!d.euAiActDate.includes('2026-08-02')) throw new Error('Wrong date: ' + d.euAiActDate)
      }},
      { name: 'checklist items have id, label, done', run: async () => {
        const d = await get('/admin/security/compliance')
        const item = d.checklist[0]
        for (const f of ['id','label','done']) {
          if (!(f in item)) throw new Error('Missing: ' + f)
        }
      }},
      { name: 'auditLog sorted newest first', run: async () => {
        const d = await get('/admin/security/compliance')
        for (let i = 0; i < d.auditLog.length - 1; i++) {
          const a = new Date(d.auditLog[i].timestamp).getTime()
          const b = new Date(d.auditLog[i+1].timestamp).getTime()
          if (a < b) throw new Error('Not sorted at index ' + i)
        }
      }},
    ],
  },
  {
    name: 'GET /admin/metrics/summary',
    tests: [
      { name: 'has all counter fields', run: async () => {
        const d = await get('/admin/metrics/summary')
        for (const f of [
          'tollgate_requests_total','tollgate_requests_last_24h','tollgate_total_cost',
          'tollgate_total_balance','tollgate_client_count','tollgate_active_clients',
          'tollgate_revoked_clients','tollgate_low_balance_clients',
          'tollgate_auth_failures_total','tollgate_blocked_calls_total',
          'tollgate_arg_scans_total','tollgate_tool_calls','ts',
        ]) {
          if (!(f in d)) throw new Error('Missing: ' + f)
        }
      }},
      { name: 'tollgate_tool_calls is a non-empty object', run: async () => {
        const d = await get('/admin/metrics/summary')
        if (typeof d.tollgate_tool_calls !== 'object' || Array.isArray(d.tollgate_tool_calls)) throw new Error('Not an object')
        if (Object.keys(d.tollgate_tool_calls).length === 0) throw new Error('Empty object')
      }},
      { name: 'active + revoked + low_balance = client_count', run: async () => {
        const d = await get('/admin/metrics/summary')
        const sum = d.tollgate_active_clients + d.tollgate_revoked_clients + d.tollgate_low_balance_clients
        if (sum !== d.tollgate_client_count) throw new Error(sum + ' !== ' + d.tollgate_client_count)
      }},
      { name: 'tollgate_requests_total > 0', run: async () => {
        const d = await get('/admin/metrics/summary')
        if (d.tollgate_requests_total <= 0) throw new Error('Expected > 0, got ' + d.tollgate_requests_total)
      }},
    ],
  },
]

// ── State ────────────────────────────────────────────────────────────────
const state = {}  // key s{i}_t{j} → { status, duration, error }
let running = false

const total = SUITES.reduce((s, su) => s + su.tests.length, 0)

function key(si, ti) { return 's' + si + '_t' + ti }

function counts() {
  const pass = Object.values(state).filter(s => s.status === 'pass').length
  const fail = Object.values(state).filter(s => s.status === 'fail').length
  const done = Object.values(state).filter(s => s.status === 'pass' || s.status === 'fail').length
  return { pass, fail, done }
}

// ── DOM update ───────────────────────────────────────────────────────────
function updateSummary() {
  const { pass, fail, done } = counts()
  document.getElementById('progress').style.width = (done / total * 100) + '%'
  document.getElementById('s-total').textContent = done + ' / ' + total + ' run'
  document.getElementById('s-pass').textContent  = '✓ ' + pass + ' passed'
  const failEl = document.getElementById('s-fail')
  failEl.textContent = '✗ ' + fail + ' failed'
  failEl.style.display = fail > 0 ? '' : 'none'
}

function updateRow(si, ti) {
  const s = state[key(si, ti)] ?? { status: 'idle' }
  const row = document.getElementById('row-' + si + '-' + ti)
  if (!row) return
  const icon = row.querySelector('.t-icon')
  const dur  = row.querySelector('.t-dur')
  const err  = row.querySelector('.t-error')
  const sym  = { idle: '·', running: '◌', pass: '✓', fail: '✗' }
  icon.className   = 't-icon ' + s.status
  icon.textContent = sym[s.status] ?? '·'
  if (dur) dur.textContent = s.duration != null ? s.duration + 'ms' : ''
  if (err) {
    err.textContent = s.error ?? ''
    err.style.display = s.error ? '' : 'none'
  }
}

// ── Run logic ────────────────────────────────────────────────────────────
async function runOne(si, ti) {
  state[key(si, ti)] = { status: 'running' }
  updateRow(si, ti)
  updateSummary()
  const t0 = Date.now()
  try {
    await SUITES[si].tests[ti].run()
    state[key(si, ti)] = { status: 'pass', duration: Date.now() - t0 }
  } catch (e) {
    state[key(si, ti)] = { status: 'fail', duration: Date.now() - t0, error: e.message }
  }
  updateRow(si, ti)
  updateSummary()
}

async function runSuite(si) {
  for (let ti = 0; ti < SUITES[si].tests.length; ti++) await runOne(si, ti)
}

async function runAll() {
  if (running) return
  running = true
  document.getElementById('run-btn').disabled = true
  for (let si = 0; si < SUITES.length; si++) await runSuite(si)
  running = false
  document.getElementById('run-btn').disabled = false
}

function resetAll() {
  for (const k of Object.keys(state)) delete state[k]
  for (let si = 0; si < SUITES.length; si++)
    for (let ti = 0; ti < SUITES[si].tests.length; ti++) updateRow(si, ti)
  updateSummary()
}

// ── Render suites ────────────────────────────────────────────────────────
function renderSuites() {
  document.getElementById('suites').innerHTML = SUITES.map((suite, si) => {
    const rows = suite.tests.map((test, ti) => \`
      <div class="test-row" id="row-\${si}-\${ti}">
        <div class="t-icon idle">·</div>
        <div class="t-name">\${test.name}</div>
        <div class="t-dur"></div>
        <button class="t-run-btn" onclick="runOne(\${si},\${ti})">run</button>
        <div class="t-error" style="display:none"></div>
      </div>
    \`).join('')
    return \`
      <div class="suite">
        <div class="suite-header" onclick="runSuite(\${si})">
          <div class="suite-name">\${suite.name}</div>
          <div class="suite-counts">\${suite.tests.length} tests</div>
          <button class="suite-run" onclick="event.stopPropagation();runSuite(\${si})">run suite</button>
        </div>
        <div class="tests">\${rows}</div>
      </div>
    \`
  }).join('')
}

// ── Boot ─────────────────────────────────────────────────────────────────
checkHealth()
setInterval(checkHealth, 30000)
renderSuites()
updateSummary()
</script>
</body>
</html>`
