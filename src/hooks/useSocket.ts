import { useEffect, useRef, useState, useCallback } from 'react'
import { io, Socket } from 'socket.io-client'
import type { ServerToClientEvents, ClientToServerEvents } from '@/types'
import { useAuthStore } from '@/stores/auth'
import { useChatStore } from '@/stores/chat'

type SocketIOClient = Socket<ServerToClientEvents, ClientToServerEvents>

// ===== Singleton socket et gestion d'état partagée =====
let socketInstance: SocketIOClient | null = null
let heartbeatInterval: ReturnType<typeof setInterval> | null = null
let visibilityTimeout: ReturnType<typeof setTimeout> | null = null
let listenersInitialized = false

let connectedState = false
const connectedSubscribers = new Set<(v: boolean) => void>()
const notifyConnected = (v: boolean) => {
  connectedState = v
  connectedSubscribers.forEach((cb) => cb(v))
}

const SOCKET_URL = process.env.NODE_ENV === 'production'
  ? 'https://chatv2.fsaidtoumani.live'
  : 'https://chatv2.fsaidtoumani.live'

function startHeartbeatImpl() {
  if (heartbeatInterval) clearInterval(heartbeatInterval)
  heartbeatInterval = setInterval(() => {
    if (socketInstance?.connected) {
      socketInstance.emit('heartbeat')
    }
  }, 30000)
}

function stopHeartbeatImpl() {
  if (heartbeatInterval) {
    clearInterval(heartbeatInterval)
    heartbeatInterval = null
  }
}

function ensureVisibilityHandlers() {
  if (typeof document === 'undefined' || typeof window === 'undefined') return

  const onVisibilityChange = () => {
    if (document.hidden) {
      if (visibilityTimeout) clearTimeout(visibilityTimeout)
      // Déconnexion différée après 5 minutes d'inactivité d'onglet
      visibilityTimeout = setTimeout(() => {
        if (socketInstance?.connected) {
          socketInstance.disconnect()
        }
      }, 1 * 60 * 1000)
    } else {
      if (visibilityTimeout) {
        clearTimeout(visibilityTimeout)
        visibilityTimeout = null
      }
      // Reconnecter si réseau OK
      if (navigator.onLine) {
        try {
          socketInstance?.connect()
        } catch { }
      }
    }
  }

  const onBeforeUnload = () => {
    try { socketInstance?.disconnect() } catch { }
  }

  window.addEventListener('beforeunload', onBeforeUnload)
  window.addEventListener('pagehide', onBeforeUnload)
  document.addEventListener('visibilitychange', onVisibilityChange)
}

function ensureNetworkHandlers() {
  if (typeof window === 'undefined') return
  const onOnline = () => {
    try { socketInstance?.connect() } catch { }
  }
  const onOffline = () => {
    try { socketInstance?.disconnect() } catch { }
  }
  window.addEventListener('online', onOnline)
  window.addEventListener('offline', onOffline)
}

function initSocketOnce(userId: string) {
  if (socketInstance) return socketInstance

  const socket: SocketIOClient = io(SOCKET_URL, {
    path: '/socket.io',
    transports: ['websocket', 'polling'],
    autoConnect: true,
    forceNew: false, // important pour éviter des doubles connexions par onglet
  })

  socketInstance = socket

  // Abonnements uniques (éviter doublons entre composants)
  if (!listenersInitialized) {
    listenersInitialized = true

    const chatStore = useChatStore.getState()

    socket.on('connect', () => {
      notifyConnected(true)
      // Authentifier côté serveur
      socket.emit('auth:connect', userId)
      startHeartbeatImpl()
      // Envoyer un premier heartbeat
      socket.emit('heartbeat')
      // Logs détaillés
      try {
        // eslint-disable-next-line no-console
        console.log('[Socket][client] connect:', { id: socket.id, userId })
      } catch { }
      // Si l'onglet est caché, on programmera une déconnexion différée
      if (typeof document !== 'undefined' && document.hidden) {
        if (visibilityTimeout) clearTimeout(visibilityTimeout)
        visibilityTimeout = setTimeout(() => {
          if (socketInstance?.connected) socketInstance.disconnect()
        }, 5 * 60 * 1000)
      }
    })

    socket.on('disconnect', () => {
      notifyConnected(false)
      stopHeartbeatImpl()
      try {
        // eslint-disable-next-line no-console
        console.log('[Socket][client] disconnect')
      } catch { }
    })

    // Diagnostics de reconnexion / erreurs
    socket.io.on('reconnect_attempt', (attempt) => {
      try { console.log('[Socket][client] reconnect_attempt', attempt) } catch { }
    })
    socket.io.on('reconnect', (attempt) => {
      try { console.log('[Socket][client] reconnect', attempt) } catch { }
    })
    socket.io.on('reconnect_error', (err) => {
      try { console.log('[Socket][client] reconnect_error', err?.message || err) } catch { }
    })
    socket.io.on('reconnect_failed', () => {
      try { console.log('[Socket][client] reconnect_failed') } catch { }
    })
    socket.on('connect_error', (err) => {
      try { console.log('[Socket][client] connect_error', err?.message || err) } catch { }
    })

    // Messages
    socket.on('message:new', (message) => {
      try { console.log('[Socket][client] message:new', { id: message.id, conversationId: message.conversationId }) } catch { }
      chatStore.addMessage(message)
      const auth = useAuthStore.getState()
      const activeConv = useChatStore.getState().activeConversation
      if (auth.user && activeConv === message.conversationId && message.senderId !== auth.user.id) {
        chatStore.markAsRead(message.id)
        socket.emit('message:read', message.id)
      }
    })

    socket.on('message:read', (messageId) => {
      try { console.log('[Socket][client] message:read', { messageId }) } catch { }
      chatStore.markAsRead(messageId)
    })

    // Frappe
    socket.on('typing:start', (userIdFrom, conversationId) => {
      try { console.log('[Socket][client] typing:start', { userIdFrom, conversationId }) } catch { }
      chatStore.setTyping(userIdFrom, conversationId, true)
    })
    socket.on('typing:stop', (userIdFrom, conversationId) => {
      try { console.log('[Socket][client] typing:stop', { userIdFrom, conversationId }) } catch { }
      chatStore.setTyping(userIdFrom, conversationId, false)
    })

    // Statuts
    socket.on('user:online', (uid) => chatStore.setUserOnline(uid, true))
    socket.on('user:offline', (uid) => chatStore.setUserOnline(uid, false))

    // Avatar mis à jour
    socket.on('user:avatar-updated', (data) => {
      const auth = useAuthStore.getState()
      if (auth.user) {
        useChatStore.getState().loadConversations(auth.user.id)
      }
    })

    ensureVisibilityHandlers()
    ensureNetworkHandlers()
  }

  return socketInstance
}

export function useSocket() {
  const [isConnected, setIsConnected] = useState<boolean>(connectedState)
  const [isNetworkOnline, setIsNetworkOnline] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true)
  const { user, isAuthenticated } = useAuthStore()

  // S'abonner aux changements de connexion partagés
  useEffect(() => {
    const sub = (v: boolean) => setIsConnected(v)
    connectedSubscribers.add(sub)
    return () => { connectedSubscribers.delete(sub) }
  }, [])

  // Gérer le réseau (état local pour l'UI)
  useEffect(() => {
    const onOnline = () => setIsNetworkOnline(true)
    const onOffline = () => setIsNetworkOnline(false)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [])

  // Init/cleanup en fonction de l'authentification
  useEffect(() => {
    if (!isAuthenticated || !user) {
      try { socketInstance?.disconnect() } catch { }
      return
    }
    initSocketOnce(user.id)
  }, [isAuthenticated, user?.id])

  // Fonctions utilitaires
  const sendMessage = (
    content: string,
    conversationId: string,
    replyToId?: string,
    type: 'TEXT' | 'IMAGE' | 'AUDIO' | 'VIDEO' = 'TEXT',
    metadata?: any
  ) => {
    if (socketInstance?.connected) {
      socketInstance.emit('message:send', content, conversationId, replyToId, type, metadata)
    }
  }

  const markAsRead = (messageId: string) => {
    if (socketInstance?.connected) {
      socketInstance.emit('message:read', messageId)
    }
  }

  const startTyping = (conversationId: string) => {
    if (socketInstance?.connected) {
      socketInstance.emit('typing:start', conversationId)
    }
  }

  const stopTyping = (conversationId: string) => {
    if (socketInstance?.connected) {
      socketInstance.emit('typing:stop', conversationId)
    }
  }

  const joinConversation = (conversationId: string) => {
    if (socketInstance?.connected) {
      socketInstance.emit('conversation:join', conversationId)
    }
  }

  const leaveConversation = (conversationId: string) => {
    if (socketInstance?.connected) {
      socketInstance.emit('conversation:leave', conversationId)
    }
  }

  return {
    socket: socketInstance,
    isConnected: isConnected && isNetworkOnline,
    isNetworkOnline,
    isSocketConnected: isConnected,
    sendMessage,
    markAsRead,
    startTyping,
    stopTyping,
    joinConversation,
    leaveConversation,
  }
}

// Hook pour gérer les indicateurs de frappe avec debounce et gestion des transitions
export function useTypingIndicator(conversationId: string) {
  const { startTyping, stopTyping } = useSocket()
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const checkIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const lastTypingTimeRef = useRef<number>(0)
  const isTypingRef = useRef<boolean>(false)

  // Fonction pour vérifier si on est en bas de la conversation
  const isAtBottom = () => {
    const messagesContainer = document.querySelector('.messages-container')
    if (!messagesContainer) return false

    const { scrollTop, scrollHeight, clientHeight } = messagesContainer
    // On considère qu'on est "en bas" si on est à moins de 100px du bas
    return scrollHeight - scrollTop - clientHeight < 100
  }

  // Fonction pour scroller vers le bas en douceur
  const scrollToBottom = () => {
    const messagesEndRef = document.querySelector('.messages-container > div:last-child')
    if (messagesEndRef) {
      messagesEndRef.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
  }

  // Fonction pour mettre à jour les classes CSS du conteneur des messages
  const updateMessagesContainerClass = (isTypingActive: boolean) => {
    const messagesContainer = document.querySelector('.messages-container')
    if (messagesContainer) {
      if (isTypingActive) {
        messagesContainer.classList.add('typing-active')
        // Scroll automatique seulement si on était déjà en bas
        if (isAtBottom()) {
          // Petit délai pour laisser la transition CSS se faire
          setTimeout(() => {
            scrollToBottom()
          }, 150)
        }
      } else {
        messagesContainer.classList.remove('typing-active')
        // Pas de scroll automatique quand l'indicateur disparaît
      }
    }
  }

  // Vérifier l'état de la saisie toutes les 3 secondes
  const startTypingCheck = () => {
    if (checkIntervalRef.current) {
      clearInterval(checkIntervalRef.current)
    }

    checkIntervalRef.current = setInterval(() => {
      const now = Date.now()
      const timeSinceLastTyping = now - lastTypingTimeRef.current

      // Si plus de 3 secondes depuis la dernière saisie et qu'on était en train de taper
      if (timeSinceLastTyping > 3000 && isTypingRef.current) {
        isTypingRef.current = false
        stopTyping(conversationId)
        updateMessagesContainerClass(false)
      }
    }, 3000) // Vérifier toutes les 3 secondes
  }

  const handleTyping = () => {
    const now = Date.now()
    lastTypingTimeRef.current = now

    // Si ce n'est pas déjà en cours de saisie
    if (!isTypingRef.current) {
      isTypingRef.current = true
      startTyping(conversationId)
      updateMessagesContainerClass(true)
      startTypingCheck()
    }

    // Annuler le timeout précédent
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
    }

    // Programmer l'arrêt de l'indicateur après 3 secondes d'inactivité
    typingTimeoutRef.current = setTimeout(() => {
      if (isTypingRef.current) {
        isTypingRef.current = false
        stopTyping(conversationId)
        updateMessagesContainerClass(false)
      }
    }, 3000)
  }

  const handleStopTyping = () => {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
    }
    if (checkIntervalRef.current) {
      clearInterval(checkIntervalRef.current)
    }

    // Arrêter immédiatement (par exemple lors de l'envoi d'un message)
    isTypingRef.current = false
    stopTyping(conversationId)
    updateMessagesContainerClass(false)
  }

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current)
      }
      if (checkIntervalRef.current) {
        clearInterval(checkIntervalRef.current)
      }
    }
  }, [])

  return {
    handleTyping,
    handleStopTyping,
  }
}