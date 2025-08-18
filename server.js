const { createServer } = require('http')
const { parse } = require('url')
const next = require('next')
const { Server } = require('socket.io')
const { PrismaClient } = require('@prisma/client')

// Charger les variables d'environnement depuis .env.local
require('dotenv').config({ path: '.env.local' })

// Importer le service de notifications push
const pushNotifications = require('./src/lib/push-notifications-server.js')

const dev = process.env.NODE_ENV !== 'production'
const hostname = 'localhost'
const PORT = process.env.PORT || 3011; // Doit correspondre au port du proxy

// Initialiser Prisma
const prisma = new PrismaClient()

// Map pour tracker les utilisateurs connectés et leur dernière activité
const connectedUsers = new Map()
const HEARTBEAT_INTERVAL = 30000 // 30 secondes
const OFFLINE_TIMEOUT = 120000 // 2 minutes

// Fonction pour mettre à jour le statut d'un utilisateur
async function updateUserStatus(userId, isOnline) {
  try {
    // Vérifier d'abord si l'utilisateur existe
    const user = await prisma.user.findUnique({
      where: { id: userId }
    })

    if (!user) {
      console.log(`Utilisateur ${userId} non trouvé dans la base de données, impossible de mettre à jour le statut`)
      return
    }

    await prisma.user.update({
      where: { id: userId },
      data: {
        isOnline,
        lastSeen: new Date()
      }
    })
  } catch (error) {
    console.error(`Erreur lors de la mise à jour du statut pour ${userId}:`, error)
  }
}

// Fonction pour vérifier les utilisateurs inactifs
function checkInactiveUsers() {
  const now = Date.now()

  for (const [userId, userData] of connectedUsers.entries()) {
    const timeSinceLastActivity = now - userData.lastActivity

    if (timeSinceLastActivity > OFFLINE_TIMEOUT && userData.isOnline) {
      // Marquer l'utilisateur comme hors ligne
      userData.isOnline = false
      updateUserStatus(userId, false)

      // Émettre l'événement de déconnexion
      userData.socket.broadcast.emit('user:offline', userId, new Date())
      console.log(`Utilisateur ${userId} marqué comme hors ligne (inactivité)`)
    }
  }
}

// Vérifier les utilisateurs inactifs toutes les 30 secondes
setInterval(checkInactiveUsers, HEARTBEAT_INTERVAL)

// Créer l'app Next.js
const app = next({ dev, hostname, port: PORT })
const handle = app.getRequestHandler()

app.prepare().then(() => {
  // Créer le serveur HTTP
  const httpServer = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url, true)
      await handle(req, res, parsedUrl)
    } catch (err) {
      console.error('Error occurred handling', req.url, err)
      res.statusCode = 500
      res.end('internal server error')
    }
  })

  // Initialiser Socket.io
  const io = new Server(httpServer, {
    cors: {
      origin: [
        'http://localhost:3010',
        'http://localhost',
        'http://localhost:8080',
        'https://chatv2.fsaidtoumani.live'
      ],
      methods: ["GET", "POST"],
      credentials: true
    },
    path: "/socket.io", // Chemin cohérent
    transports: ['websocket', 'polling'], // Forcer WebSocket en priorité
    allowEIO3: true, // Compatibilité avec les anciennes versions
    pingTimeout: 60000, // Timeout plus long pour les appels
    pingInterval: 25000, // Interval plus court pour la réactivité
    upgradeTimeout: 10000, // Timeout pour l'upgrade WebSocket
    maxHttpBufferSize: 1e8, // Buffer plus grand pour les données WebRTC
    allowRequest: (req, callback) => {
      // Autoriser toutes les requêtes pour le développement
      callback(null, true);
    }
  })

  // Gestionnaire des connexions Socket.io
  io.on('connection', (socket) => {
    console.log(`[Socket][server] connection: ${socket.id}`)

    // Authentification
    socket.on('auth:connect', async (userId) => {
      if (userId) {
        socket.userId = userId
        socket.join(`user:${userId}`)

        // Ajouter l'utilisateur à la map des connectés
        connectedUsers.set(userId, {
          socket,
          lastActivity: Date.now(),
          isOnline: true
        })

        // Mettre à jour le statut dans la base de données
        await updateUserStatus(userId, true)

        socket.broadcast.emit('user:online', userId)
        console.log(`[Socket][server] user connected: ${userId} (socket ${socket.id})`)
      }
    })

    // Heartbeat pour maintenir la connexion active
    socket.on('heartbeat', () => {
      if (socket.userId && connectedUsers.has(socket.userId)) {
        const userData = connectedUsers.get(socket.userId)
        userData.lastActivity = Date.now()
        userData.isOnline = true
        // console.log(`[Socket][server] heartbeat from ${socket.userId}`)
      }
    })

    // Messages
    socket.on('message:send', async (content, conversationId, replyToId, type = 'TEXT', metadata = null) => {
      if (!socket.userId) return

      try {
        console.log('[Socket][server] message:send', { from: socket.userId, conversationId, type })
        const message = await prisma.message.create({
          data: {
            content,
            conversationId,
            senderId: socket.userId,
            type: type,
            replyToId,
            metadata: metadata,
          },
          include: {
            sender: {
              select: {
                id: true,
                username: true,
                displayName: true,
                avatar: true,
              }
            }
          }
        })

        io.to(`conversation:${conversationId}`).emit('message:new', message)

        // Mettre à jour l'horodatage de la conversation
        await prisma.conversation.update({
          where: { id: conversationId },
          data: { updatedAt: new Date() }
        })

        // 📱 Envoyer des notifications push aux utilisateurs hors ligne
        const connectedUsers = pushNotifications.getConnectedUsers(io)
        await pushNotifications.sendMessageNotification(message, connectedUsers)

      } catch (error) {
        console.error("[Socket][server] message:send error:", error)
        // Optionnel: émettre un événement d'erreur au client
        socket.emit('message:error', "Impossible d'envoyer le message")
      }
    })

    // Indicateurs de frappe
    socket.on('typing:start', (conversationId) => {
      if (!socket.userId) return
      // console.log('[Socket][server] typing:start', { userId: socket.userId, conversationId })
      socket.to(`conversation:${conversationId}`).emit('typing:start', socket.userId, conversationId)
    })

    socket.on('typing:stop', (conversationId) => {
      if (!socket.userId) return
      // console.log('[Socket][server] typing:stop', { userId: socket.userId, conversationId })
      socket.to(`conversation:${conversationId}`).emit('typing:stop', socket.userId, conversationId)
    })

    // Conversations
    socket.on('conversation:join', (conversationId) => {
      if (!socket.userId) return
      console.log('[Socket][server] conversation:join', { userId: socket.userId, conversationId })
      socket.join(`conversation:${conversationId}`)
    })

    socket.on('conversation:leave', (conversationId) => {
      if (!socket.userId) return
      console.log('[Socket][server] conversation:leave', { userId: socket.userId, conversationId })
      socket.leave(`conversation:${conversationId}`)
    })

    // Lecture des messages
    socket.on('message:read', (messageId) => {
      if (!socket.userId) return
      // TODO: Mettre à jour la base de données
      // console.log('[Socket][server] message:read', { by: socket.userId, messageId })
      socket.broadcast.emit('message:read', messageId, new Date())
    })

    // ===== GESTION DES APPELS VOCAUX =====

    // Initiation d'un appel
    socket.on('call:initiate', (callData) => {
      if (!socket.userId) return

      console.log(`[Socket] Appel initié par ${socket.userId} vers ${callData.to.id}`)

      // Envoyer l'appel au destinataire
      socket.to(`user:${callData.to.id}`).emit('call:initiate', callData)

      // Confirmer à l'appelant que l'appel a été initié
      socket.emit('call:initiated', {
        callId: callData.callId,
        status: 'calling',
        recipient: callData.to
      })
    })

    // Acceptation d'un appel
    socket.on('call:accept', (data) => {
      if (!socket.userId) return

      console.log(`[Socket] Appel ${data.callId} accepté par ${socket.userId}`)

      // Informer l'appelant que l'appel est accepté
      socket.broadcast.emit('call:accept', data)
    })

    // Rejet d'un appel
    socket.on('call:reject', (data) => {
      if (!socket.userId) return

      console.log(`[Socket] Appel ${data.callId} rejeté par ${socket.userId}`)

      // Informer l'appelant que l'appel est rejeté
      socket.broadcast.emit('call:reject', data)
    })

    // Offre WebRTC
    socket.on('call:offer', (data) => {
      if (!socket.userId) return

      console.log(`[Socket] Offre WebRTC pour l'appel ${data.callId}`)

      // Transférer l'offre au destinataire
      socket.to(`user:${data.to}`).emit('call:offer', data)
    })

    // Réponse WebRTC
    socket.on('call:answer', (data) => {
      if (!socket.userId) return

      console.log(`[Socket] Réponse WebRTC pour l'appel ${data.callId}`)

      // Transférer la réponse à l'appelant
      socket.to(`user:${data.to}`).emit('call:answer', data)
    })

    // Candidats ICE
    socket.on('call:ice-candidate', (data) => {
      if (!socket.userId) return

      console.log(`[Socket] Candidat ICE pour l'appel ${data.callId}`)

      // Transférer le candidat à l'autre participant
      socket.to(`user:${data.to}`).emit('call:ice-candidate', data)
    })

    // Fin d'appel
    socket.on('call:end', (data) => {
      if (!socket.userId) return

      console.log(`[Socket] Fin d'appel ${data.callId} par ${socket.userId}`)

      // Informer l'autre participant
      socket.broadcast.emit('call:end', data)
    })

    // Mute/démute
    socket.on('call:mute', (data) => {
      if (!socket.userId) return

      console.log(`[Socket] Mute toggle pour l'appel ${data.callId}: ${data.isMuted}`)

      // Informer l'autre participant
      socket.broadcast.emit('call:mute', data)
    })

    // Toggle vidéo (pour futurs appels vidéo)
    socket.on('call:video-toggle', (data) => {
      if (!socket.userId) return

      console.log(`[Socket] Video toggle pour l'appel ${data.callId}: ${data.isVideoEnabled}`)

      // Informer l'autre participant
      socket.broadcast.emit('call:video-toggle', data)
    })

    // ===== GESTION DES MISE À JOUR DE PROFIL =====

    // Mise à jour d'avatar
    socket.on('profile:avatar-updated', async (userData) => {
      if (!socket.userId) return

      console.log(`[Socket] Avatar mis à jour pour ${socket.userId}`)

      // Diffuser la mise à jour à tous les utilisateurs connectés
      socket.broadcast.emit('user:avatar-updated', {
        userId: socket.userId,
        avatar: userData.avatar,
        displayName: userData.displayName
      })
    })

    // ===== FIN GESTION DES MISE À JOUR DE PROFIL =====

    // Déconnexion
    socket.on('disconnect', async () => {
      if (socket.userId) {
        // Retirer l'utilisateur de la map des connectés
        connectedUsers.delete(socket.userId)

        // Mettre à jour le statut dans la base de données
        await updateUserStatus(socket.userId, false)

        socket.broadcast.emit('user:offline', socket.userId, new Date())
        console.log(`[Socket][server] user disconnected: ${socket.userId} (socket ${socket.id})`)
      }
    })
  })

  // Démarrer le serveur
  httpServer
    .once('error', (err) => {
      console.error(err)
      process.exit(1)
    })
    .listen(PORT, () => {
      console.log(`> Serveur prêt sur http${dev ? '' : 's'}://${hostname}:${PORT}`)
      console.log('> Socket.io activé')
    })
})
