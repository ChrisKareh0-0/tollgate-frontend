import { Router } from 'express'
import { z } from 'zod'
import {
  clients, toolUsage, timeSeries, balanceHistory,
  createClient, topupClient, revokeClient, restoreClient,
} from '../store.js'

export const clientsRouter = Router()

// GET /clients
clientsRouter.get('/', (_req, res) => {
  res.json(Array.from(clients.values()))
})

// GET /clients/:id
clientsRouter.get('/:id', (req, res) => {
  const client = clients.get(req.params.id)
  if (!client) { res.status(404).json({ error: 'Client not found' }); return }
  res.json(client)
})

// GET /clients/:id/tools
clientsRouter.get('/:id/tools', (req, res) => {
  if (!clients.has(req.params.id)) { res.status(404).json({ error: 'Client not found' }); return }
  res.json(toolUsage.get(req.params.id) ?? [])
})

// GET /clients/:id/time-series
clientsRouter.get('/:id/time-series', (req, res) => {
  if (!clients.has(req.params.id)) { res.status(404).json({ error: 'Client not found' }); return }
  const days = parseInt(req.query.days as string) || 30
  const series = timeSeries.get(req.params.id) ?? []
  res.json(series.slice(-days))
})

// GET /clients/:id/balance-history
clientsRouter.get('/:id/balance-history', (req, res) => {
  if (!clients.has(req.params.id)) { res.status(404).json({ error: 'Client not found' }); return }
  res.json(balanceHistory.get(req.params.id) ?? [])
})

// POST /clients — create
const CreateClientSchema = z.object({
  name: z.string().min(1).max(100),
  initialBalance: z.number().min(0).optional().default(0),
})

clientsRouter.post('/', (req, res) => {
  const result = CreateClientSchema.safeParse(req.body)
  if (!result.success) { res.status(400).json({ error: result.error.flatten() }); return }
  const client = createClient(result.data.name, result.data.initialBalance)
  res.status(201).json(client)
})

// POST /clients/:id/topup
const TopupSchema = z.object({
  amount: z.number().positive().max(10000),
})

clientsRouter.post('/:id/topup', (req, res) => {
  const result = TopupSchema.safeParse(req.body)
  if (!result.success) { res.status(400).json({ error: result.error.flatten() }); return }
  const client = topupClient(req.params.id, result.data.amount)
  if (!client) { res.status(404).json({ error: 'Client not found or revoked' }); return }
  res.json(client)
})

// POST /clients/:id/revoke
clientsRouter.post('/:id/revoke', (req, res) => {
  const client = revokeClient(req.params.id)
  if (!client) { res.status(404).json({ error: 'Client not found' }); return }
  res.json(client)
})

// POST /clients/:id/restore
clientsRouter.post('/:id/restore', (req, res) => {
  const client = restoreClient(req.params.id)
  if (!client) { res.status(404).json({ error: 'Client not found' }); return }
  res.json(client)
})
