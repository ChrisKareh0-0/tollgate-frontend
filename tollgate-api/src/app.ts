import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import { adminAuth } from './middleware/auth.js'
import { clientsRouter } from './routes/clients.js'
import { analyticsRouter } from './routes/analytics.js'
import { latencyRouter } from './routes/latency.js'
import { securityRouter } from './routes/security.js'
import { metricsRouter } from './routes/metrics.js'
import { uiRouter } from './routes/ui.js'

export function createApp() {
  const app = express()

  app.use(helmet({
    contentSecurityPolicy: false, // allow inline scripts in the UI panel
  }))
  app.use(cors({
    origin: process.env.FRONTEND_URL ?? 'http://localhost:5199',
    credentials: true,
  }))
  app.use(express.json())
  app.use(morgan('dev'))

  // Backend dev UI — no auth (localhost only in prod)
  app.use('/ui', uiRouter)

  // Health check — no auth
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', ts: new Date().toISOString() })
  })

  // All admin routes under /admin prefix, require admin key
  app.use('/admin/clients',         adminAuth, clientsRouter)
  app.use('/admin/analytics',       adminAuth, analyticsRouter)
  app.use('/admin/latency',         adminAuth, latencyRouter)
  app.use('/admin/security',        adminAuth, securityRouter)
  app.use('/admin/metrics',         adminAuth, metricsRouter)

  // 404
  app.use((_req, res) => {
    res.status(404).json({ error: 'Not found' })
  })

  return app
}
