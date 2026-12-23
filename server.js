const { createServer } = require('http')
const { parse } = require('url')
const next = require('next')
const { Server } = require('socket.io')
const { PrismaClient } = require('@prisma/client')
const { getSessionUserIdFromCookieHeader } = require('./src/lib/session')

// Charger les variables d'environnement Next.js et Prisma
require('dotenv').config({ path: ['.env.local', '.env'] })

// Importer le service de notifications push
const pushNotifications = require('./src/lib/push-notifications-server.js')

const dev = process.env.NODE_ENV !== 'production'
const hostname = 'localhost'
const PORT = process.env.PORT || 3011; // Doit correspondre au port du proxy

// Initialiser Prisma
const prisma = new PrismaClient()

// Map pour tracker les utilisateurs connectés et leur dernière activité
const connectedUsers = new Map()
const activeCalls = new Map()
const HEARTBEAT_INTERVAL = 30000 // 30 secondes
const OFFLINE_TIMEOUT = 120000 // 2 minutes

async function isConversationParticipant(conversationId, userId) {
  if (typeof conversationId !== 'string' || !conversationId) return false
  const participant = await prisma.conversationParticipant.findUnique({
    where: { conversationId_userId: { conversationId, userId } },
    select: { id: true }
  })
  return Boolean(participant)
}

function getCallRecipient(callId, userId) {
  const call = activeCalls.get(callId)
  if (!call) return null
  if (call.callerId === userId) return call.recipientId
  if (call.recipientId === userId) return call.callerId
  return null
}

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
      origin: process.env.WEBAUTHN_ORIGIN || 'http://localhost:3010',
      methods: ["GET", "POST"],
      credentials: true
    },
    path: "/socket.io", // Chemin cohérent
    transports: ['websocket', 'polling'], // Forcer WebSocket en priorité
    allowEIO3: true, // Compatibilité avec les anciennes versions
    pingTimeout: 60000, // Timeout plus long pour les appels
    pingInterval: 25000, // Interval plus court pour la réactivité
    upgradeTimeout: 10000, // Timeout pour l'upgrade WebSocket
    maxHttpBufferSize: 1e8 // Buffer plus grand pour les données WebRTC
  })

  io.use(async (socket, next) => {
    try {
      const userId = getSessionUserIdFromCookieHeader(socket.request.headers.cookie)
      if (!userId) return next(new Error('Authentification requise'))

      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true }
      })
      if (!user) return next(new Error('Session invalide'))

      socket.data.userId = user.id
      next()
    } catch (error) {
      next(error)
    }
  })

  // Gestionnaire des connexions Socket.io
  io.on('connection', (socket) => {
    const userId = socket.data.userId
    console.log(`[Socket][server] authenticated connection: ${socket.id}`)

    socket.join(`user:${userId}`)
    connectedUsers.set(userId, {
      socket,
      lastActivity: Date.now(),
      isOnline: true
    })
    updateUserStatus(userId, true)
    socket.broadcast.emit('user:online', userId)
    console.log(`[Socket][server] user connected: ${userId} (socket ${socket.id})`)

    // Heartbeat pour maintenir la connexion active
    socket.on('heartbeat', () => {
      if (connectedUsers.has(userId)) {
        const userData = connectedUsers.get(userId)
        userData.lastActivity = Date.now()
        userData.isOnline = true
      }
    })

    // Messages
    socket.on('message:send', async (content, conversationId, replyToId, type = 'TEXT', metadata = null) => {
      try {
        if (!await isConversationParticipant(conversationId, userId)) {
          socket.emit('message:error', 'Conversation non autorisée')
          return
        }

        console.log('[Socket][server] message:send', { from: userId, conversationId, type })
        const message = await prisma.message.create({
          data: {
            content,
            conversationId,
            senderId: userId,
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
    socket.on('typing:start', async (conversationId) => {
      if (await isConversationParticipant(conversationId, userId)) {
        socket.to(`conversation:${conversationId}`).emit('typing:start', userId, conversationId)
      }
    })

    socket.on('typing:stop', async (conversationId) => {
      if (await isConversationParticipant(conversationId, userId)) {
        socket.to(`conversation:${conversationId}`).emit('typing:stop', userId, conversationId)
      }
    })

    // Conversations
    socket.on('conversation:join', async (conversationId) => {
      if (!await isConversationParticipant(conversationId, userId)) return
      console.log('[Socket][server] conversation:join', { userId, conversationId })
      socket.join(`conversation:${conversationId}`)
    })

    socket.on('conversation:leave', (conversationId) => {
      socket.leave(`conversation:${conversationId}`)
    })

    // Lecture des messages
    socket.on('message:read', async (messageId) => {
      const message = await prisma.message.findFirst({
        where: {
          id: messageId,
          senderId: { not: userId },
          conversation: { participants: { some: { userId } } }
        },
        select: { id: true, conversationId: true, senderId: true }
      })
      if (!message) return

      const readAt = new Date()
      await prisma.message.update({
        where: { id: message.id },
        data: { status: 'READ', readAt }
      })
      await prisma.conversationParticipant.updateMany({
        where: { conversationId: message.conversationId, userId },
        data: { lastReadAt: readAt }
      })
      io.to(`conversation:${message.conversationId}`).emit('message:read', messageId, readAt)
      io.to(`user:${message.senderId}`).emit('message:read', messageId, readAt)
    })

    // ===== GESTION DES APPELS VOCAUX =====

    // Initiation d'un appel
    socket.on('call:initiate', async (callData) => {
      if (
        !callData ||
        typeof callData.callId !== 'string' ||
        typeof callData.conversationId !== 'string' ||
        typeof callData.to?.id !== 'string' ||
        activeCalls.has(callData.callId)
      ) return

      let conversation
      try {
        conversation = await prisma.conversation.findFirst({
          where: {
            id: callData.conversationId,
            participants: { some: { userId } }
          },
          include: {
            participants: {
              include: {
                user: {
                  select: { id: true, username: true, displayName: true, avatar: true }
                }
              }
            }
          }
        })
      } catch (error) {
        console.error('[Socket] Échec de la validation de la conversation d’appel:', error)
        return
      }
      const caller = conversation?.participants.find(participant => participant.userId === userId)?.user
      const recipient = conversation?.participants.find(participant => participant.userId === callData.to.id)?.user
      if (!caller || !recipient || recipient.id === userId) return

      activeCalls.set(callData.callId, {
        callerId: userId,
        recipientId: recipient.id,
        conversationId: conversation.id
      })
      io.to(`user:${recipient.id}`).emit('call:initiate', {
        ...callData,
        from: caller,
        to: recipient
      })
      socket.emit('call:initiated', {
        callId: callData.callId,
        status: 'calling',
        recipient
      })
    })

    // Acceptation d'un appel
    socket.on('call:accept', (data) => {
      const call = activeCalls.get(data?.callId)
      if (!call || call.recipientId !== userId) return
      socket.to(`user:${call.callerId}`).emit('call:accept', { ...data, from: userId })
    })

    // Rejet d'un appel
    socket.on('call:reject', (data) => {
      const call = activeCalls.get(data?.callId)
      if (!call || call.recipientId !== userId) return
      socket.to(`user:${call.callerId}`).emit('call:reject', { ...data, from: userId })
      activeCalls.delete(data.callId)
    })

    // Offre WebRTC
    socket.on('call:offer', (data) => {
      const recipientId = getCallRecipient(data?.callId, userId)
      const call = activeCalls.get(data?.callId)
      if (!recipientId || !call || data.to !== recipientId || data.conversationId !== call.conversationId) return
      socket.to(`user:${recipientId}`).emit('call:offer', { ...data, from: userId })
    })

    // Réponse WebRTC
    socket.on('call:answer', (data) => {
      const recipientId = getCallRecipient(data?.callId, userId)
      const call = activeCalls.get(data?.callId)
      if (!recipientId || !call || data.to !== recipientId || data.conversationId !== call.conversationId) return
      socket.to(`user:${recipientId}`).emit('call:answer', { ...data, from: userId })
    })

    // Candidats ICE
    socket.on('call:ice-candidate', (data) => {
      const recipientId = getCallRecipient(data?.callId, userId)
      const call = activeCalls.get(data?.callId)
      if (!recipientId || !call || data.to !== recipientId || data.conversationId !== call.conversationId) return
      socket.to(`user:${recipientId}`).emit('call:ice-candidate', { ...data, from: userId })
    })

    // Fin d'appel
    socket.on('call:end', (data) => {
      const recipientId = getCallRecipient(data?.callId, userId)
      if (!recipientId) return
      socket.to(`user:${recipientId}`).emit('call:end', { ...data, from: userId })
      activeCalls.delete(data.callId)
    })

    // Mute/démute
    socket.on('call:mute', (data) => {
      const recipientId = getCallRecipient(data?.callId, userId)
      if (!recipientId) return
      socket.to(`user:${recipientId}`).emit('call:mute', { ...data, from: userId })
    })

    // Toggle vidéo (pour futurs appels vidéo)
    socket.on('call:video-toggle', (data) => {
      const recipientId = getCallRecipient(data?.callId, userId)
      if (!recipientId) return
      socket.to(`user:${recipientId}`).emit('call:video-toggle', { ...data, from: userId })
    })

    // ===== GESTION DES MISE À JOUR DE PROFIL =====

    // Mise à jour d'avatar
    socket.on('profile:avatar-updated', async (userData) => {
      console.log(`[Socket] Avatar mis à jour pour ${userId}`)

      // Diffuser la mise à jour à tous les utilisateurs connectés
      socket.broadcast.emit('user:avatar-updated', {
        userId,
        avatar: userData.avatar,
        displayName: userData.displayName
      })
    })

    // ===== FIN GESTION DES MISE À JOUR DE PROFIL =====

    // Déconnexion
    socket.on('disconnect', async () => {
      connectedUsers.delete(userId)
      await updateUserStatus(userId, false)
      socket.broadcast.emit('user:offline', userId, new Date())
      console.log(`[Socket][server] user disconnected: ${userId} (socket ${socket.id})`)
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
