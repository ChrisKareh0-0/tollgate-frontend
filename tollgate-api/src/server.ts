import 'dotenv/config'
import http from 'http'
import { createApp } from './app.js'
import { attachWebSocket } from './ws.js'

const PORT = process.env.PORT ?? 4000
const app = createApp()
const server = http.createServer(app)

attachWebSocket(server)

server.listen(PORT, () => {
  console.log(`Tollgate API  →  http://localhost:${PORT}`)
  console.log(`WebSocket     →  ws://localhost:${PORT}/admin/ws`)
})
