import { WebSocketServer, WebSocket } from 'ws'
import type { Server } from 'http'
import { securityEvents } from './store.js'

let wss: WebSocketServer | null = null

export function attachWebSocket(server: Server) {
  wss = new WebSocketServer({ server, path: '/admin/ws' })

  wss.on('connection', (ws, req) => {
    const key = new URL(req.url ?? '', 'http://localhost').searchParams.get('key')
      ?? req.headers['x-admin-key']
    const expected = process.env.ADMIN_KEY ?? 'tollgate-admin-secret'

    if (key !== expected) {
      ws.close(1008, 'Unauthorized')
      return
    }

    // Send last 10 events on connect
    ws.send(JSON.stringify({ type: 'snapshot', events: securityEvents.slice(0, 10) }))

    ws.on('error', () => {/* ignore */})
  })

  return wss
}

// Broadcast a new security event to all connected WS clients
export function broadcastEvent(event: (typeof securityEvents)[number]) {
  if (!wss) return
  const msg = JSON.stringify({ type: 'event', event })
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) client.send(msg)
  })
}
