import { NextRequest } from 'next/server'
import { Server as HTTPServer } from 'http'
import { Server as IOServer } from 'socket.io'
import { initSocket, handleConnection } from '@/lib/socket'
import type { ServerToClientEvents, ClientToServerEvents } from '@/types'

interface SocketServer extends HTTPServer {
  io?: IOServer<ClientToServerEvents, ServerToClientEvents>
}

export async function GET() {
  const res = new Response()

  // Cast pour accéder au serveur HTTP sous-jacent
  const httpServer = (res as unknown as { socket?: { server?: SocketServer } }).socket?.server

  if (!httpServer) {
    return new Response('Server not available', { status: 500 })
  }

  if (!httpServer.io) {
    console.log('Initialisation du serveur Socket.io...')

    const io = initSocket(httpServer)
    httpServer.io = io

    // Gérer les connexions
    io.on('connection', (socket) => {
      handleConnection(io, socket)
    })

    console.log('Serveur Socket.io démarré sur le port', process.env.PORT || 3000)
  } else {
    console.log('Serveur Socket.io déjà initialisé')
  }

  return new Response('Socket.io server running', { status: 200 })
}

// Gérer les requêtes POST pour Socket.io
export async function POST(req: NextRequest) {
  return GET(req)
}