# Tollgate — Full Build Documentation

> A complete record of every architectural decision, implementation detail, and technology choice made while building the Tollgate internal ops dashboard system. This document is intended to be educational: you should be able to read it top to bottom and understand *why* each thing exists, not just *what* it is.

---

## Table of Contents

1. [Project Context](#1-project-context)
2. [System Architecture](#2-system-architecture)
3. [Backend: tollgate-api](#3-backend-tollgate-api)
   - [Tech Stack Rationale](#31-tech-stack-rationale)
   - [Project Structure](#32-project-structure)
   - [In-Memory Store Design](#33-in-memory-store-design)
   - [TypeScript Types](#34-typescript-types)
   - [Middleware: Admin Authentication](#35-middleware-admin-authentication)
   - [Route: Clients](#36-route-clients)
   - [Route: Analytics](#37-route-analytics)
   - [Route: Latency](#38-route-latency)
   - [Route: Security](#39-route-security)
   - [Route: Metrics](#310-route-metrics)
   - [WebSocket: Real-Time Events](#311-websocket-real-time-events)
   - [Express App Assembly](#312-express-app-assembly)
   - [HTTP Server & Entry Point](#313-http-server--entry-point)
   - [Testing Strategy](#314-testing-strategy)
4. [Frontend: tollgate-dashboard](#4-frontend-tollgate-dashboard)
   - [Tech Stack Rationale](#41-tech-stack-rationale)
   - [Project Structure](#42-project-structure)
   - [Tailwind CSS 4 Setup](#43-tailwind-css-4-setup)
   - [API Client Layer](#44-api-client-layer)
   - [TanStack Router Setup](#45-tanstack-router-setup)
   - [TanStack Query Setup](#46-tanstack-query-setup)
   - [UI Components](#47-ui-components)
   - [Layout & Navigation](#48-layout--navigation)
   - [Page: Clients](#49-page-clients)
   - [Page: Client Detail](#410-page-client-detail)
   - [Page: Analytics](#411-page-analytics)
   - [Page: Latency](#412-page-latency)
   - [Page: Threat Feed](#413-page-threat-feed)
   - [Page: Tool Registry](#414-page-tool-registry)
   - [Page: Compliance](#415-page-compliance)
   - [Recharts & Gradient Bars](#416-recharts--gradient-bars)
5. [Key Design Decisions](#5-key-design-decisions)
6. [Data Flow Diagram](#6-data-flow-diagram)
7. [Environment Variables](#7-environment-variables)
8. [Running the Projects](#8-running-the-projects)

---

## 1. Project Context

Tollgate is an **internal admin dashboard** for operators who run an MCP (Model Context Protocol) proxy gateway. The gateway sits between AI agents and backend tools (filesystem, databases, shell, web). It meters usage, enforces access control, scans arguments, and blocks dangerous calls.

The dashboard gives operators visibility into:

- **Billing & Metering** — which clients are consuming tokens, what it costs, when their balance will run dry
- **Security & Compliance** — which calls were blocked, which auth keys failed, EU AI Act compliance readiness

There is no public-facing surface. Every route (except `/health`) is protected by an admin key.

---

## 2. System Architecture

```
Browser (React SPA)
    │
    │  HTTP REST (port 4000, /admin/*)
    │  WebSocket  (port 4000, /admin/ws)
    ▼
tollgate-api (Express + TypeScript)
    │
    ├── In-memory store (Maps + arrays)
    │   └── Swap for PostgreSQL/Redis when ready
    │
    └── (future) MCP Gateway process
```

**Why a separate API instead of bundling with the dashboard?**

1. The dashboard is a Vite SPA — it can't run server code. It must call an HTTP API.
2. The API can later be connected to a real database/gateway without touching the frontend.
3. Tests can be written against the API in isolation using `supertest` without a browser.

---

## 3. Backend: tollgate-api

### 3.1 Tech Stack Rationale

| Technology | Version | Why |
|---|---|---|
| **Express 5** | ^5.2 | Minimal, well-understood HTTP framework. v5 adds native async error propagation (no need to call `next(err)`). |
| **TypeScript** | ^6.0 | End-to-end type safety. Types are shared between routes and the in-memory store, preventing shape mismatches. |
| **ESM (`"type": "module"`)** | — | Modern module system. Required for `tsx` to work cleanly, and aligns with how modern Node.js works. |
| **tsx** | ^4.21 | Runs TypeScript directly in dev without a build step. No `ts-node` overhead. |
| **zod** | ^4.4 | Runtime schema validation for request bodies. Provides structured error messages. |
| **helmet** | ^8.1 | Sets secure HTTP headers with one line. |
| **cors** | ^2.8 | Allows the frontend origin (`http://localhost:5199`) to make cross-origin requests. |
| **morgan** | ^1.10 | Request logging in dev (`dev` format: colored, concise). |
| **ws** | ^8.20 | Lightweight WebSocket server for real-time event streaming. |
| **uuid** | ^14 | Generates unique IDs for new clients and security events. |
| **vitest** | ^4.1 | Test runner. Same config format as Vite, works with ESM out of the box. |
| **supertest** | ^7.2 | Makes HTTP requests against an Express app without starting a real server. |

### 3.2 Project Structure

```
tollgate-api/
├── src/
│   ├── app.ts              ← Express app factory (no listen() call)
│   ├── server.ts           ← HTTP server, WebSocket attach, listen()
│   ├── store.ts            ← In-memory data (Maps, arrays, helpers)
│   ├── types.ts            ← Shared TypeScript interfaces
│   ├── ws.ts               ← WebSocket server logic
│   ├── middleware/
│   │   └── auth.ts         ← Admin key check
│   ├── routes/
│   │   ├── clients.ts
│   │   ├── analytics.ts
│   │   ├── latency.ts
│   │   ├── security.ts
│   │   └── metrics.ts
│   └── tests/
│       ├── clients.test.ts
│       ├── analytics.test.ts
│       ├── latency.test.ts
│       ├── security.test.ts
│       └── metrics.test.ts
├── package.json
└── tsconfig.json
```

**Why `createApp()` instead of `app.listen()` directly?**

Tests import `createApp()` and call it fresh per test file. If the app called `listen()` at module level, every test import would try to bind the same port and fail. Separating app construction from server startup is a fundamental Node.js testing pattern.

### 3.3 In-Memory Store Design

`src/store.ts` contains all persistent data as module-level `Map` objects and arrays. This data lives for the lifetime of the Node.js process.

```typescript
// Five clients with realistic seeded data
export const clients: Map<string, Client> = new Map([...])

// Per-client tool usage breakdown
export const toolUsage: Map<string, ToolUsage[]> = new Map([...])

// 30-day time series, one point per day per client
export const timeSeries: Map<string, TimeSeriesPoint[]> = new Map([...])

// Balance top-up and deduction history
export const balanceHistory: Map<string, BalanceHistory[]> = new Map([...])

// Security events: blocked calls, auth failures, arg scans
export const securityEvents: SecurityEvent[] = [...]

// Tool registry: all registered tools with metadata
export const toolRegistry: Tool[] = [...]
```

**Why Maps and not a database?**

The dashboard was specified to work out of the box without any infrastructure. Maps give O(1) lookups by client ID (same as a database primary key lookup), and the seeded data mirrors what the frontend mock data looked like. When you're ready to add PostgreSQL, you replace the `Map.get()` calls with `SELECT` queries — the route logic doesn't change.

**Time series generation (`genSeries`):**

```typescript
function genSeries(days: number, baseCalls: number, baseCost: number): TimeSeriesPoint[]
```

Generates `days + 1` data points with a ±30% random jitter (`0.7 + Math.random() * 0.6`). This produces charts that look realistic rather than flat lines. Each point also has p50/p95/p99 latency values with realistic percentile gaps.

**Helper functions:**

- `createClient(name, initialBalance)` — generates UUID + masked API key, initializes empty tool usage and an empty time series
- `topupClient(id, amount)` — adds to balance, appends to balance history, upgrades `low_balance` to `active` if balance crosses $20
- `revokeClient(id)` — sets status to `revoked`, pushes a security event (visible in the audit log)
- `restoreClient(id)` — sets status to `active` or `low_balance` depending on current balance

### 3.4 TypeScript Types

`src/types.ts` defines every shared interface used across routes and the store:

```typescript
type ClientStatus = 'active' | 'revoked' | 'low_balance'
type Classification = 'READ' | 'WRITE' | 'DESTRUCTIVE'
type SecurityEventType = 'blocked' | 'auth_failure' | 'arg_scan'
```

Using union types (not enums) keeps the code portable — enums in TypeScript compile to JavaScript objects, which can cause issues with ESM tree-shaking and are harder to serialise to JSON.

### 3.5 Middleware: Admin Authentication

`src/middleware/auth.ts`:

```typescript
export function adminAuth(req, res, next): void {
  const key = req.headers['x-admin-key']
           ?? req.headers['authorization']?.replace('Bearer ', '')
  const expected = process.env.ADMIN_KEY ?? 'tollgate-admin-secret'
  if (key !== expected) {
    res.status(401).json({ error: 'Unauthorized' })
    return
  }
  next()
}
```

**Two ways to authenticate:**
1. `x-admin-key: tollgate-admin-secret` header — preferred for API clients and Bruno
2. `Authorization: Bearer tollgate-admin-secret` — compatible with standard Bearer token clients

**Why the `?? 'tollgate-admin-secret'` fallback?**

In development and testing, you don't want to set env vars just to run. The fallback lets `npm test` and `npm run dev` work without a `.env` file. In production, set `ADMIN_KEY` to a real secret.

### 3.6 Route: Clients

`GET /admin/clients` — returns all clients as an array from `clients.values()`.

`GET /admin/clients/:id` — `Map.get(id)` with 404 if missing.

`GET /admin/clients/:id/tools` — returns the `ToolUsage[]` array for that client.

`GET /admin/clients/:id/time-series` — accepts `?days=N`, slices the last N points from the stored array. Default 30.

`GET /admin/clients/:id/balance-history` — returns `BalanceHistory[]`, empty array if none.

`POST /admin/clients` — validated with Zod:
```typescript
const CreateClientSchema = z.object({
  name: z.string().min(1).max(100),
  initialBalance: z.number().min(0).optional().default(0),
})
```
Responds 201 with the created client object.

`POST /admin/clients/:id/topup` — Zod validates `amount: z.number().positive().max(10000)`. Calls `topupClient()`.

`POST /admin/clients/:id/revoke` — no body needed. Calls `revokeClient()`. Returns 404 if client not found.

`POST /admin/clients/:id/restore` — calls `restoreClient()`.

**Why Zod instead of manual validation?**

Manual validation looks like:
```typescript
if (!req.body.name || typeof req.body.name !== 'string') { ... }
if (req.body.amount <= 0 || typeof req.body.amount !== 'number') { ... }
```

Zod schemas are declarative, composable, and produce structured error objects automatically. The `result.error.flatten()` call gives the frontend a predictable error shape to display.

### 3.7 Route: Analytics

`GET /admin/analytics` — aggregates across all clients:

1. Sums `totalCalls` and `totalCost` from every client
2. Merges all `ToolUsage` arrays into a single map, summing calls and costs per tool name
3. Sorts tools by cost descending, takes top 6
4. Merges per-client time series by date key, averaging the latency percentiles
5. Returns `AnalyticsSummary`

**The time series merge:** Each client has its own day-labeled series. The merge iterates all series, groups by the string date label (e.g., `"May 9"`), sums calls and cost, and averages p50/p95/p99. This gives a system-wide view.

### 3.8 Route: Latency

`GET /admin/latency` — latency-focused view:

1. Aggregates `avgLatencyMs` per tool across all clients (some tools appear in multiple clients)
2. Sorts tools by average latency descending
3. Uses `c1` (prod-backend-svc, highest volume) as the representative source for percentile time series
4. Computes overall p50/p95/p99 by averaging across the last 14 days of c1's series

**Why use c1 for percentiles?** Using all clients equally would average a high-volume service (48k calls/day) with a dev workspace (100 calls/day), making the percentiles meaninglessly low. The highest-volume client is the most representative of real-world performance.

### 3.9 Route: Security

`GET /admin/security/events` — query params: `type`, `clientId`, `limit`, `offset`

Validates `type` against the known enum before filtering. Returns `{ total, events }` where `total` is the pre-filter count for pagination. Events are sorted newest-first.

`GET /admin/security/events/export` — returns CSV with proper `Content-Type: text/csv` and `Content-Disposition` headers for browser download. Quotes are escaped in the reason field since reasons contain commas.

`GET /admin/security/tools` — returns `toolRegistry` filtered by `classification` query param (case-insensitive via `.toUpperCase()`).

`GET /admin/security/auth-failures` — query param `?hours=N` (default 24):

1. Filters `securityEvents` to `auth_failure` type within the window
2. Groups failures by reason into `missing`, `invalid`, `revoked` buckets
3. Builds an hourly time series with a bucket for every hour in the window
4. Detects brute force: clients with 3+ failures in the last 10 minutes
5. Extracts revocation history (auth failures where reason contains "revoked")

`GET /admin/security/compliance` — EU AI Act compliance view:
- Hardcodes deadline as `2026-08-02`
- Computes `daysUntilDeadline` from `Date.now()`
- Returns a static checklist of 8 compliance items (some done, some not)
- Returns full security event log as audit trail, sorted newest-first

### 3.10 Route: Metrics

`GET /admin/metrics/summary` — Prometheus-style counters in JSON format:

```json
{
  "tollgate_requests_total": 72657,
  "tollgate_requests_last_24h": 4210,
  "tollgate_total_cost": 483.86,
  "tollgate_total_balance": 209.40,
  "tollgate_client_count": 5,
  "tollgate_active_clients": 2,
  "tollgate_revoked_clients": 1,
  "tollgate_low_balance_clients": 1,
  "tollgate_auth_failures_total": 1,
  "tollgate_blocked_calls_total": 4,
  "tollgate_arg_scans_total": 1,
  "tollgate_tool_calls": { "read_file": 24280, "bash": 6411, ... },
  "ts": "2026-05-09T15:00:00.000Z"
}
```

**Why JSON instead of Prometheus text format?**

Prometheus text format (`# HELP metric description\n metric value`) requires a special parser. Frontend JavaScript has no built-in Prometheus parser. JSON is directly usable. If you later add Prometheus scraping, you can add a second endpoint that formats the same data in text format.

### 3.11 WebSocket: Real-Time Events

`src/ws.ts` — attaches a `ws.WebSocketServer` to the existing HTTP server on path `/admin/ws`.

**Authentication:** The WebSocket upgrade request carries auth via:
1. `x-admin-key` header (for clients that can set headers on WS upgrade)
2. `?key=<adminKey>` query parameter (for browser `new WebSocket(url)` which can't set headers)

**On connect:** Sends a JSON snapshot of the last 10 security events immediately so the client has data before the next real-time event.

**`broadcastEvent(event)`:** Called by route handlers when a significant event occurs (e.g., a new security event is created). Serialises the event as JSON and sends to all open connections.

**Why attach to the HTTP server instead of a new port?**

A separate WebSocket port requires CORS/firewall changes and complicates deployment. Sharing the HTTP server's port means the same reverse proxy config handles both HTTP and WebSocket (nginx uses `Upgrade: websocket` header to route).

### 3.12 Express App Assembly

`src/app.ts` — the `createApp()` factory:

```typescript
export function createApp() {
  const app = express()

  app.use(helmet())
  app.use(cors({ origin: 'http://localhost:5199', credentials: true }))
  app.use(express.json())
  app.use(morgan('dev'))

  app.get('/health', (_req, res) => res.json({ status: 'ok', ts: ... }))

  app.use('/admin/clients',   adminAuth, clientsRouter)
  app.use('/admin/analytics', adminAuth, analyticsRouter)
  app.use('/admin/latency',   adminAuth, latencyRouter)
  app.use('/admin/security',  adminAuth, securityRouter)
  app.use('/admin/metrics',   adminAuth, metricsRouter)

  app.use((_req, res) => res.status(404).json({ error: 'Not found' }))

  return app
}
```

**Middleware order matters:**
1. `helmet()` first — sets security headers before any response goes out
2. `cors()` second — adds CORS headers so the browser's preflight check passes
3. `express.json()` — parses request bodies before route handlers see them
4. `morgan('dev')` — logs after body parsing so it can log response times
5. Auth middleware (`adminAuth`) is applied **per-router**, not globally, so `/health` stays open

**Why `/admin/*` prefix?**

All protected routes live under `/admin` so a reverse proxy can apply rate-limiting or additional auth to that prefix in one rule. The health check at `/health` is intentionally outside `/admin` — monitoring services like Kubernetes liveness probes shouldn't need an admin key.

### 3.13 HTTP Server & Entry Point

`src/server.ts`:

```typescript
import http from 'node:http'
import { createApp } from './app.js'
import { attachWebSocket } from './ws.js'

const app = createApp()
const server = http.createServer(app)
attachWebSocket(server)

server.listen(PORT, () => console.log(`Tollgate API on :${PORT}`))
```

**Why `http.createServer(app)` instead of `app.listen()`?**

`app.listen()` internally calls `http.createServer(app).listen()` but returns the Express app, not the underlying `http.Server`. `ws.WebSocketServer` needs the raw `http.Server` instance to intercept upgrade requests. So we create the server explicitly to hold the reference.

### 3.14 Testing Strategy

Tests use **Vitest** with **supertest**. Vitest is configured in `vitest.config.ts` (or in `package.json`) to use the ESM environment.

**Pattern:** Every test file:
1. Imports `createApp()` — gets a fresh app instance
2. Uses `request(app).get(path).set(AUTH)` — supertest wraps the app in an internal HTTP server for the duration of the test, no port binding
3. Asserts on status codes and body shape

**Test files and what they cover:**

| File | Tests | What's covered |
|---|---|---|
| `clients.test.ts` | 25 | CRUD, topup, revoke, restore, 404s, validation |
| `analytics.test.ts` | 7 | Shape, sorting, positive totals |
| `latency.test.ts` | 6 | Percentile ordering, time series shape |
| `security.test.ts` | 17 | Events filtering, CSV export, tool registry, compliance |
| `metrics.test.ts` | 10 | Summary shape, auth failure endpoint, time windows |

**Why not mock the store?**

The store is plain in-memory data — there's nothing to mock. Mocking would test the mock, not the real aggregation logic. The real store is fast (microseconds) and deterministic enough for testing.

---

## 4. Frontend: tollgate-dashboard

### 4.1 Tech Stack Rationale

| Technology | Version | Why |
|---|---|---|
| **Vite 8** | ^8.0 | Fastest dev server available. HMR updates in <50ms. |
| **React 19** | ^19.2 | Latest stable. Concurrent features, `use()` hook. |
| **TypeScript** | ~6.0 | Type safety end-to-end. |
| **TanStack Router** | ^1.169 | Type-safe routing. Route params are typed — `useParams()` returns typed objects, not `string | undefined`. Supports loaders and search params with full type inference. |
| **TanStack Query** | ^5.100 | Server state management. Handles loading/error/stale states, background refetch, cache invalidation, and mutations with rollback. |
| **TanStack Table v8** | ^8.21 | Headless table with sorting, filtering, pagination. You own the markup — no style conflicts. |
| **Recharts 3** | ^3.8 | SVG-based charts. Composable — you build charts from primitives (`<BarChart>`, `<Bar>`, `<XAxis>` etc.). Works with custom SVG `<defs>` for gradients. |
| **Tailwind CSS 4** | ^4.3 | CSS-first configuration. No `tailwind.config.js` needed — configure via `@theme` in CSS. |
| **@tailwindcss/vite** | ^4.3 | Integrates Tailwind into Vite's pipeline directly (no PostCSS config needed). |
| **lucide-react** | ^1.14 | Clean icon set, tree-shakeable. |
| **clsx + tailwind-merge** | latest | `cn()` utility — merges Tailwind classes safely, avoiding duplicate/conflicting class names. |

### 4.2 Project Structure

```
tollgate-dashboard/
├── src/
│   ├── main.tsx            ← React root, QueryClient, RouterProvider
│   ├── router.tsx          ← TanStack Router route tree
│   ├── lib/
│   │   ├── api.ts          ← API client (fetch wrapper)
│   │   └── utils.ts        ← formatCurrency, formatMs, etc.
│   ├── components/
│   │   ├── Layout.tsx      ← Sidebar + PageHeader
│   │   └── ui/
│   │       ├── Badge.tsx   ← Status/classification badges
│   │       └── StatCard.tsx← KPI metric cards
│   └── pages/
│       ├── ClientsPage.tsx
│       ├── ClientDetailPage.tsx
│       ├── AnalyticsPage.tsx
│       ├── LatencyPage.tsx
│       ├── ThreatFeedPage.tsx
│       ├── ToolRegistryPage.tsx
│       └── CompliancePage.tsx
├── index.html
├── vite.config.ts
└── src/index.css
```

### 4.3 Tailwind CSS 4 Setup

Tailwind 4 is a complete rewrite. Instead of `tailwind.config.js`, all configuration lives in CSS:

```css
/* src/index.css */
@import "tailwindcss";

@theme {
  --font-sans: 'Syne', sans-serif;
  --font-mono: 'JetBrains Mono', monospace;
  --color-bg: #0a0a0b;
  --color-surface: #111113;
  --color-border: #1e1e21;
  --color-accent: #c8ff00;
  --color-muted: #6b7280;
}
```

`vite.config.ts`:
```typescript
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
})
```

**Why no PostCSS?** The `@tailwindcss/vite` plugin handles everything Tailwind needs in the Vite pipeline. PostCSS is only needed if you have other PostCSS plugins (autoprefixer, etc.) — Tailwind 4 includes its own equivalent transforms.

**Design system — industrial dark:**
- Background: `#0a0a0b` (near-black, slightly warm)
- Surface: `#111113` (cards, panels)
- Border: `#1e1e21` (subtle separator)
- Accent: `#c8ff00` (acid green — draws the eye to KPIs and active states)
- Fonts: Syne (headings, labels — geometric grotesque) + JetBrains Mono (code values, IDs, keys)

### 4.4 API Client Layer

`src/lib/api.ts` — a thin `apiFetch` wrapper around `fetch`:

```typescript
const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:4000'
const KEY  = import.meta.env.VITE_ADMIN_KEY ?? 'tollgate-admin-secret'

async function apiFetch<T>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      'x-admin-key': KEY,
      ...opts?.headers,
    },
  })
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`)
  return res.json() as Promise<T>
}
```

Then named exports for each API call:
```typescript
export const api = {
  clients: {
    list: () => apiFetch<Client[]>('/admin/clients'),
    get: (id: string) => apiFetch<Client>(`/admin/clients/${id}`),
    create: (body: CreateClientBody) => apiFetch<Client>('/admin/clients', { method: 'POST', body: JSON.stringify(body) }),
    topup: (id: string, amount: number) => apiFetch<Client>(`/admin/clients/${id}/topup`, { method: 'POST', body: JSON.stringify({ amount }) }),
    revoke: (id: string) => apiFetch<Client>(`/admin/clients/${id}/revoke`, { method: 'POST' }),
    restore: (id: string) => apiFetch<Client>(`/admin/clients/${id}/restore`, { method: 'POST' }),
  },
  // ... analytics, latency, security, metrics
}
```

**Why a structured `api` object instead of individual exported functions?**

Grouping by domain (`api.clients.list`, `api.security.events`) makes it easy to find all calls related to a feature. Flat exports (`listClients`, `getClient`, `createClient`) work fine for small APIs but become hard to navigate as the surface grows.

### 4.5 TanStack Router Setup

`src/router.tsx`:

```typescript
import { createRouter, createRoute, createRootRoute } from '@tanstack/react-router'
import { Layout } from './components/Layout'

const rootRoute = createRootRoute({ component: Layout })

const clientsRoute     = createRoute({ getParentRoute: () => rootRoute, path: '/' })
const clientDetailRoute = createRoute({ getParentRoute: () => rootRoute, path: '/billing/client/$id' })
const analyticsRoute   = createRoute({ getParentRoute: () => rootRoute, path: '/billing/analytics' })
// ...

export const router = createRouter({
  routeTree: rootRoute.addChildren([
    clientsRoute, clientDetailRoute, analyticsRoute, ...
  ])
})
```

**Why TanStack Router over React Router?**

TanStack Router gives you fully inferred types for `useParams()`. With React Router, `useParams()` returns `Record<string, string | undefined>`. With TanStack Router:
```typescript
const { id } = useParams({ from: '/billing/client/$id' }) // id: string, not string | undefined
```
No runtime checks needed. The types come from the route definition.

**Layout as root route component:** The `Layout` component wraps every route because it's the `component` of `rootRoute`. Every child route renders inside `<Outlet />` in the Layout.

### 4.6 TanStack Query Setup

`src/main.tsx`:

```typescript
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,         // data considered fresh for 30s
      refetchOnWindowFocus: false, // don't refetch when user returns to tab
    },
  },
})
```

**`staleTime: 30_000`:** Dashboard data doesn't need to be realtime for most panels. 30 seconds avoids hammering the API on every render while still feeling live.

**Per-query overrides:** The Threat Feed uses `refetchInterval: 15_000` to poll for new security events every 15 seconds.

**Mutations pattern:**

```typescript
const topupMutation = useMutation({
  mutationFn: ({ id, amount }) => api.clients.topup(id, amount),
  onSuccess: () => queryClient.invalidateQueries({ queryKey: ['clients'] }),
})
```

`invalidateQueries` tells TanStack Query to refetch all queries with key `['clients']`. This is how the client list updates after a topup without a full page reload.

### 4.7 UI Components

**`Badge`** — status and classification indicators:

```typescript
const variants = {
  active:      'bg-green-500/10 text-green-400 border-green-500/20',
  revoked:     'bg-red-500/10 text-red-400 border-red-500/20',
  low_balance: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
  destructive: 'bg-red-500/15 text-red-400 border-red-500/20',
  write:       'bg-blue-500/10 text-blue-400 border-blue-500/20',
  read:        'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  blocked:     'bg-red-600/10 text-red-300 border-red-600/20',
  auth_failure:'bg-orange-500/10 text-orange-400 border-orange-500/20',
  arg_scan:    'bg-yellow-500/10 text-yellow-300 border-yellow-500/20',
}
```

**`StatCard`** — KPI metric display with color states:

```typescript
interface StatCardProps {
  label: string
  value: string | number
  sub?: string
  color?: 'accent' | 'warn' | 'danger' | 'default'
}
```

`accent` = acid green (positive metric), `warn` = yellow (approaching limit), `danger` = red (exceeded), `default` = white.

### 4.8 Layout & Navigation

`src/components/Layout.tsx`:

```typescript
const NAV = [
  { section: 'Billing', items: [
    { label: 'Clients',    to: '/',                    icon: Users },
    { label: 'Analytics',  to: '/billing/analytics',   icon: BarChart2 },
    { label: 'Latency',    to: '/billing/latency',     icon: Activity },
  ]},
  { section: 'Security', items: [
    { label: 'Threat Feed', to: '/security/events',     icon: Shield },
    { label: 'Tool Registry',to: '/security/tools',     icon: Tool },
    { label: 'Compliance',  to: '/security/compliance', icon: CheckSquare },
  ]},
]
```

Uses TanStack Router's `<Link>` with `activeProps` to apply active styling. The `data-[status=active]` attribute applied by TanStack Router's `Link` component drives the visual active state via Tailwind.

### 4.9 Page: Clients

`ClientsPage.tsx` — the dashboard landing page.

**Data fetching:**
```typescript
const { data: clients = [] } = useQuery({
  queryKey: ['clients'],
  queryFn: api.clients.list,
})
```

**Local search filter** — `useState` for the search string, `useMemo` to filter:
```typescript
const filtered = useMemo(
  () => clients.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.id.includes(search)
  ),
  [clients, search]
)
```

This is a client-side filter — no API call on each keystroke. For 5–50 clients, this is faster than a debounced API call.

**Mutations:** `revokeMutation`, `restoreMutation`, `createMutation` — all call `queryClient.invalidateQueries(['clients'])` on success.

**Days-until-exhaustion calculation** (`utils.ts`):
```typescript
export function daysUntilExhaustion(balance: number, dailyBurn: number): number | null {
  if (dailyBurn <= 0) return null
  return Math.floor(balance / dailyBurn)
}
```

Displayed as a warning badge if < 7 days remaining.

### 4.10 Page: Client Detail

`ClientDetailPage.tsx` — pulls four separate queries in parallel:

```typescript
const { data: client }  = useQuery(['client', id], () => api.clients.get(id))
const { data: tools }   = useQuery(['client-tools', id], () => api.clients.tools(id))
const { data: series }  = useQuery(['client-series', id], () => api.clients.timeSeries(id))
const { data: balHist } = useQuery(['client-bal', id], () => api.clients.balanceHistory(id))
```

TanStack Query fires all four in parallel since they have different keys. No `Promise.all` needed — just four `useQuery` calls.

**Charts:**
- Calls over time: `AreaChart` (shows volume visually)
- Cost over time: `AreaChart` (paired with calls, same time axis)
- Balance history: `LineChart` (shows topup events as spikes)
- Tool breakdown: table with classification badges and latency

### 4.11 Page: Analytics

`AnalyticsPage.tsx`:

**Gradient bar chart for top tools by cost:**
```tsx
<BarChart data={topTools}>
  <defs>
    <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#c8ff00" stopOpacity={0.9} />
      <stop offset="100%" stopColor="#c8ff00" stopOpacity={0.2} />
    </linearGradient>
  </defs>
  <Bar dataKey="cost" fill="url(#barGrad)" radius={[4, 4, 0, 0]} />
</BarChart>
```

The `x1="0" y1="0" x2="0" y2="1"` defines a **vertical** gradient (top to bottom). `stopOpacity` controls the transparency at each end, creating the fade effect.

**Client breakdown:** horizontal bars per client, sorted by cost.

### 4.12 Page: Latency

`LatencyPage.tsx`:

**P50/P95/P99 over time:** `LineChart` with three `Line` components, different stroke colors. The percentile ordering constraint (p50 ≤ p95 ≤ p99) is enforced in the backend's data generation, so the chart always looks correct.

**Tool latency bar chart:** gradient bars (same technique as Analytics), sorted by slowest-first.

**StatCards:** p50, p95, p99 displayed prominently at the top.

### 4.13 Page: Threat Feed

`ThreatFeedPage.tsx`:

**Auto-polling:**
```typescript
const { data } = useQuery({
  queryKey: ['security-events', typeFilter],
  queryFn: () => api.security.events({ type: typeFilter }),
  refetchInterval: 15_000,
})
```

The `typeFilter` in the query key is important: changing the filter creates a new query key, so TanStack Query treats it as a different query and fetches immediately rather than serving the cached (wrong-filter) result.

**Expandable event rows:** Each event row has an expand button that toggles a sub-row showing the raw `args` JSON string. This uses local state `Set<string>` of expanded event IDs.

**Event type filter buttons:** `useState` for the current filter. The buttons update the filter which updates the query key which triggers a refetch.

### 4.14 Page: Tool Registry

`ToolRegistryPage.tsx`:

Shows all registered tools with their classification (`READ` / `WRITE` / `DESTRUCTIVE`), backend, call count, and whether they're blocked.

**Classification filter:** client-side filter buttons (same pattern as Clients page search).

**Blocked tools** are highlighted with a red `Badge`.

### 4.15 Page: Compliance

`CompliancePage.tsx`:

**Compliance checklist:** maps over the `checklist` array from the API. Each item has a checkbox icon (done = green checkmark, not done = empty circle) and label.

**EU AI Act countdown:** `daysUntilDeadline` from the API. Displayed as a `StatCard` with `danger` color if < 90 days remaining.

**Audit log:** the full security events list, sorted newest-first, with timestamp, client, tool, and reason.

### 4.16 Recharts & Gradient Bars

Recharts renders SVG. SVG supports `<linearGradient>` elements inside `<defs>`. The gradient is defined once inside the chart and referenced by ID on the `<Bar>` or `<Area>` component.

**Vertical gradient (for vertical bars):**
```xml
<linearGradient id="myGrad" x1="0" y1="0" x2="0" y2="1">
  <!-- x1/y1/x2/y2 are in the unit square (0-1) -->
  <!-- y goes from 0 (top) to 1 (bottom) -->
</linearGradient>
```

**Horizontal gradient (for horizontal bars):**
```xml
<linearGradient id="myGrad" x1="0" y1="0" x2="1" y2="0">
  <!-- x goes from 0 (left) to 1 (right) -->
</linearGradient>
```

**Area chart gradient (under the line):**
```xml
<linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
  <stop offset="5%" stopColor="#c8ff00" stopOpacity={0.15} />
  <stop offset="95%" stopColor="#c8ff00" stopOpacity={0} />
</linearGradient>
```
Then `<Area fill="url(#areaGrad)" stroke="#c8ff00" />`.

---

## 5. Key Design Decisions

### In-memory store vs database

The store is designed so route logic is identical whether data comes from a `Map` or a SQL query. Adding PostgreSQL means replacing `clients.get(id)` with `db.query('SELECT * FROM clients WHERE id = $1', [id])` — the route handler shape doesn't change.

### All routes under `/admin/*`

Allows a single reverse proxy rule (`location /admin { ... }`) to apply rate limiting, additional auth, or IP allowlisting to all protected endpoints without touching the application.

### `createApp()` factory pattern

Enables isolated test instances. Tests don't share state because each test file calls `createApp()` which creates an independent Express instance (but shares the module-level store, which is fine since tests use the seeded data and clean up after mutations).

### TanStack Query keys include filter state

`queryKey: ['security-events', typeFilter]` — filter changes bust the cache. This is the correct TanStack Query pattern: the key should include everything that affects the server response. A common mistake is using a static key and then manually checking if the filter changed.

### Zod for validation, not custom middleware

Zod schemas are colocated with the route that uses them. This keeps the validation logic close to the route logic and makes it easy to see the accepted shape of a request without hunting through middleware files.

---

## 6. Data Flow Diagram

```
User action (e.g., "Top Up $50")
    │
    ▼
useMutation.mutate({ id: 'c1', amount: 50 })
    │
    ▼
api.clients.topup('c1', 50)
  → POST /admin/clients/c1/topup
    { amount: 50 }
    │
    ▼ Express
adminAuth middleware
  checks x-admin-key header ✓
    │
    ▼
TopupSchema.safeParse(req.body)
  validates amount > 0 ✓
    │
    ▼
topupClient('c1', 50)
  clients.get('c1').balance += 50
  balanceHistory.get('c1').push({ event: 'topup', amount: 50, ... })
  if balance >= 20 → status = 'active'
    │
    ▼
res.json(updatedClient) → 200 OK
    │
    ▼
onSuccess: queryClient.invalidateQueries(['clients'])
    │
    ▼
TanStack Query refetches GET /admin/clients
    │
    ▼
React re-renders ClientsPage with updated balance
```

---

## 7. Environment Variables

### tollgate-api

| Variable | Default | Description |
|---|---|---|
| `PORT` | `4000` | HTTP server port |
| `ADMIN_KEY` | `tollgate-admin-secret` | Admin key for x-admin-key header |
| `FRONTEND_URL` | `http://localhost:5199` | CORS allowed origin |

### tollgate-dashboard

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:4000` | Base URL for API calls |
| `VITE_ADMIN_KEY` | `tollgate-admin-secret` | Admin key sent in x-admin-key header |

Create `.env` files in each project root to override defaults.

---

## 8. Running the Projects

```bash
# Terminal 1 — API
cd tollgate-api
npm install
npm run dev
# → Tollgate API on :4000

# Terminal 2 — Dashboard
cd tollgate-dashboard
npm install
npm run dev
# → http://localhost:5199

# Run backend tests
cd tollgate-api
npm test
# → 55+ tests passing
```

**Verify API is working:**
```bash
curl http://localhost:4000/health
# {"status":"ok","ts":"..."}

curl -H "x-admin-key: tollgate-admin-secret" http://localhost:4000/admin/clients
# [...array of 5 clients...]
```
