import { Server as HTTPServer } from 'http'
import { Server as IOServer, Socket } from 'socket.io'
import { PrismaClient } from '@prisma/client'
import { sendMessageNotification, sendPushNotificationToUser } from './push-notifications'
import type { PushNotificationPayload } from './push-notifications'
import { getSessionUserIdFromCookieHeader } from './session'
import type { ServerToClientEvents, ClientToServerEvents, Message, MessageMetadata } from '@/types'

// Initialiser Prisma
const prisma = new PrismaClient()

// Extension du type Socket pour ajouter userId
interface SocketWithUser extends Socket<ClientToServerEvents, ServerToClientEvents> {
  userId?: string
}

// Configuration Socket.io pour production HTTPS
export const config = {
  api: {
    bodyParser: false,
  },
}

// Initialisation du serveur Socket.io
export function initSocket(httpServer: HTTPServer): IOServer<ClientToServerEvents, ServerToClientEvents> {
  const io = new IOServer<ClientToServerEvents, ServerToClientEvents>(httpServer, {
    path: '/api/socket.io',
    addTrailingSlash: false,
    cors: {
      origin: process.env.WEBAUTHN_ORIGIN || 'http://localhost:3010',
      methods: ["GET", "POST"],
      credentials: true
    },
    transports: ['websocket', 'polling'],
    allowEIO3: true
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

      const authenticatedSocket = socket as SocketWithUser
      authenticatedSocket.userId = user.id
      next()
    } catch (error) {
      next(error instanceof Error ? error : new Error('Session invalide'))
    }
  })

  return io
}

// Gestionnaire des événements Socket.io
export function handleConnection(
  io: IOServer<ClientToServerEvents, ServerToClientEvents>,
  socket: SocketWithUser
) {
  console.log(`Nouvelle connexion: ${socket.id}`)

  const userId = socket.userId
  if (!userId) {
    socket.disconnect()
    return
  }
  socket.join(`user:${userId}`)
  prisma.user.update({
    where: { id: userId },
    data: { isOnline: true, lastSeen: new Date() }
  }).catch(error => console.error('Erreur mise à jour statut en ligne:', error))
  socket.broadcast.emit('user:online', userId)

  // Gestion des messages
  socket.on('message:send', async (
    content: string,
    conversationId: string,
    replyToId?: string,
    type?: 'TEXT' | 'IMAGE' | 'AUDIO' | 'VIDEO' | 'FILE' | 'SYSTEM',
    metadata?: MessageMetadata
  ) => {
    try {
      if (!socket.userId) {
        console.error('Tentative d\'envoi de message sans authentification')
        return
      }

      // Vérifier que la conversation existe
      const conversation = await prisma.conversation.findUnique({
        where: { id: conversationId },
        include: {
          participants: true
        }
      })

      if (!conversation) {
        console.error(`Conversation ${conversationId} non trouvée`)
        return
      }

      // Vérifier que l'utilisateur est un participant
      const isParticipant = conversation.participants.some(p => p.userId === socket.userId)
      if (!isParticipant) {
        console.error(`Utilisateur ${socket.userId} n'est pas participant de la conversation ${conversationId}`)
        return
      }

      // Créer le message dans la base de données
      // Préparer les données du message en fonction du type
      const isMedia = type === 'IMAGE' || type === 'VIDEO' || type === 'AUDIO' || type === 'FILE'
      const message = await prisma.message.create({
        data: {
          content, // pour compatibilité, on conserve l'URL aussi dans content
          conversationId,
          senderId: socket.userId!,
          type: (type ?? 'TEXT') as any,
          replyToId,
          status: 'SENT',
          mediaUrl: isMedia ? content : null,
          mediaType: isMedia && typeof metadata === 'object' && metadata && 'mimeType' in metadata ? (metadata as any).mimeType as string : null,
          metadata: metadata as any,
        },
        include: {
          sender: {
            select: {
              id: true,
              username: true,
              displayName: true,
              shortId: true,
              isOnline: true,
              lastSeen: true,
              createdAt: true,
              updatedAt: true,
            }
          }
        }
      })

      // Mettre à jour la date de la conversation
      await prisma.conversation.update({
        where: { id: conversationId },
        data: { updatedAt: new Date() }
      })

      // Envoyer le message à tous les participants de la conversation (room conversation)
      io.to(`conversation:${conversationId}`).emit('message:new', message as unknown as Message)

      // Envoyer aussi le message aux rooms utilisateur pour toucher les clients
      // qui n'ont pas rejoint la room de la conversation (liste de conversations ouverte)
      conversation.participants.forEach((participant) => {
        io.to(`user:${participant.userId}`).emit('message:new', message as unknown as Message)
      })

      // Envoyer des notifications push aux participants hors ligne (sans Socket)
      try {
        // 1) Déterminer les utilisateurs actuellement connectés (avec socket)
        const connectedUsers = new Set<string>()
        for (const [_, s] of io.sockets.sockets) {
          const anySocket = s as unknown as { userId?: string }
          if (anySocket.userId) connectedUsers.add(anySocket.userId)
        }

        // 2) Récupérer les participants éligibles (hors expéditeur) avec abonnements actifs
        const convo = await prisma.conversation.findUnique({
          where: { id: conversationId },
          include: {
            participants: {
              where: { userId: { not: socket.userId! } },
              include: {
                user: {
                  include: { pushSubscriptions: { where: { isActive: true } } }
                }
              }
            }
          }
        })

        if (convo) {
          const offlineParticipants = convo.participants.filter(p => p.user.pushSubscriptions.length > 0 && !connectedUsers.has(p.userId))

          if (offlineParticipants.length > 0) {
            const payload: PushNotificationPayload = {
              title: `Nouveau message de ${message.sender.displayName || message.sender.username}`,
              body: content.length > 100 ? `${content.substring(0, 100)}...` : content,
              icon: '/icons/icon-192x192.png',
              badge: '/icons/icon-32x32.png',
              tag: `msg-${message.id}`.slice(0, 32),
              data: {
                type: 'message',
                conversationId,
                messageId: message.id,
                senderId: socket.userId!,
                senderName: message.sender.displayName || message.sender.username,
                timestamp: message.createdAt.toISOString(),
              },
              actions: [
                { action: 'view', title: 'Voir', icon: '/icons/chat-icon.svg' },
                { action: 'reply', title: 'Répondre', icon: '/icons/chat-icon.svg' },
              ],
              requireInteraction: false,
              silent: false,
            }

            await Promise.allSettled(
              offlineParticipants.map(p => sendPushNotificationToUser(p.userId, payload))
            )
            console.log(`📱 Notifications push envoyées (offline) pour le message ${message.id} à ${offlineParticipants.length} utilisateur(s)`)
          }
        }
      } catch (notificationError) {
        console.error('Erreur lors de l\'envoi des notifications push (offline):', notificationError)
        // Ne pas faire échouer l'envoi du message si les notifications échouent
      }

      console.log(`Message envoyé dans ${conversationId} par ${socket.userId}`)
    } catch (error) {
      console.error('Erreur envoi message:', error)
      // En production, on pourrait envoyer une notification d'erreur
    }
  })

  // Marquer un message comme lu
  socket.on('message:read', async (messageId: string) => {
    try {
      if (!socket.userId) return

      const readAt = new Date()

      // Mettre à jour le statut du message dans la base de données
      const existingMessage = await prisma.message.findFirst({
        where: {
          id: messageId,
          senderId: { not: socket.userId },
          conversation: { participants: { some: { userId: socket.userId } } }
        },
        select: { id: true, conversationId: true, senderId: true }
      })
      if (!existingMessage) return

      const message = await prisma.message.update({
        where: { id: existingMessage.id },
        data: {
          status: 'READ',
          readAt
        },
        select: { id: true, conversationId: true, senderId: true }
      })

      // Mettre à jour le lastReadAt du participant lecteur pour cette conversation
      if (message?.conversationId && socket.userId) {
        await prisma.conversationParticipant.updateMany({
          where: { conversationId: message.conversationId, userId: socket.userId },
          data: { lastReadAt: readAt }
        })
      }

      // Notifier les autres participants dans la room de la conversation
      if (message?.conversationId) {
        io.to(`conversation:${message.conversationId}`).emit('message:read', messageId, readAt)
      }

      // Notifier aussi l'expéditeur directement via sa room utilisateur pour garantir la réception
      if (message?.senderId) {
        io.to(`user:${message.senderId}`).emit('message:read', messageId, readAt)
      }

    } catch (error) {
      console.error('Erreur lecture message:', error)
    }
  })

  // Indicateurs de frappe
  socket.on('typing:start', async (conversationId: string) => {
    if (!socket.userId) return

    const isParticipant = await prisma.conversationParticipant.findUnique({
      where: { conversationId_userId: { conversationId, userId: socket.userId } },
      select: { id: true }
    })
    if (isParticipant) socket.to(`conversation:${conversationId}`).emit('typing:start', socket.userId, conversationId)
  })

  socket.on('typing:stop', async (conversationId: string) => {
    if (!socket.userId) return

    const isParticipant = await prisma.conversationParticipant.findUnique({
      where: { conversationId_userId: { conversationId, userId: socket.userId } },
      select: { id: true }
    })
    if (isParticipant) socket.to(`conversation:${conversationId}`).emit('typing:stop', socket.userId, conversationId)
  })

  // Rejoindre une conversation
  socket.on('conversation:join', async (conversationId: string) => {
    if (!socket.userId) return

    const isParticipant = await prisma.conversationParticipant.findUnique({
      where: { conversationId_userId: { conversationId, userId: socket.userId } },
      select: { id: true }
    })
    if (!isParticipant) return

    socket.join(`conversation:${conversationId}`)
    console.log(`Utilisateur ${socket.userId} a rejoint la conversation ${conversationId}`)
  })

  // Quitter une conversation
  socket.on('conversation:leave', (conversationId: string) => {
    if (!socket.userId) return

    socket.leave(`conversation:${conversationId}`)
    console.log(`Utilisateur ${socket.userId} a quitté la conversation ${conversationId}`)
  })

  // Déconnexion
  socket.on('disconnect', () => {
    if (socket.userId) {
      // Mettre à jour le statut hors ligne dans la base de données
      prisma.user.update({
        where: { id: socket.userId },
        data: {
          isOnline: false,
          lastSeen: new Date()
        }
      }).catch(err => console.error('Erreur mise à jour statut hors ligne:', err))

      // Notifier que l'utilisateur est hors ligne
      socket.broadcast.emit('user:offline', socket.userId, new Date())

      console.log(`Utilisateur ${socket.userId} déconnecté`)
    }

    console.log(`Connexion fermée: ${socket.id}`)
  })
}

// Hook côté client pour Socket.io
export interface SocketContextType {
  socket: IOServer<ClientToServerEvents, ServerToClientEvents> | null
  isConnected: boolean
}

// Types pour les événements étendus
declare module 'socket.io' {
  interface Socket {
    userId?: string
  }
}