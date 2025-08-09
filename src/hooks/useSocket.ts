import { useEffect, useRef, useState, useCallback } from 'react'
import { io, Socket } from 'socket.io-client'
import type { ServerToClientEvents, ClientToServerEvents } from '@/types'
import { useAuthStore } from '@/stores/auth'
import { useChatStore } from '@/stores/chat'

type SocketIOClient = Socket<ServerToClientEvents, ClientToServerEvents>

export function useSocket() {
  const socketRef = useRef<SocketIOClient | null>(null)
  const heartbeatIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const [isNetworkOnline, setIsNetworkOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true)
  const { user, isAuthenticated } = useAuthStore()
  const { addMessage, setTyping, setUserOnline, loadConversations, markAsRead: markAsReadInStore, activeConversation } = useChatStore()

  // Fonction pour envoyer un heartbeat
  const sendHeartbeat = useCallback(() => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('heartbeat')
    }
  }, [])

  // Démarrer le système de heartbeat
  const startHeartbeat = useCallback(() => {
    if (heartbeatIntervalRef.current) {
      clearInterval(heartbeatIntervalRef.current)
    }

    // Envoyer un heartbeat toutes les 30 secondes
    heartbeatIntervalRef.current = setInterval(sendHeartbeat, 30000)
  }, [sendHeartbeat])

  // Arrêter le système de heartbeat
  const stopHeartbeat = useCallback(() => {
    if (heartbeatIntervalRef.current) {
      clearInterval(heartbeatIntervalRef.current)
      heartbeatIntervalRef.current = null
    }
  }, [])

  // Surveillance de l'état de la connexion réseau
  useEffect(() => {
    const handleOnline = () => setIsNetworkOnline(true)
    const handleOffline = () => setIsNetworkOnline(false)

    // Surveillance de l'activité de l'utilisateur pour maintenir le statut en ligne
    const handleUserActivity = () => {
      sendHeartbeat()
    }

    // Événements pour détecter l'activité de l'utilisateur
    const activityEvents = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click']

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    // Ajouter les écouteurs d'activité utilisateur
    activityEvents.forEach(event => {
      document.addEventListener(event, handleUserActivity, { passive: true })
    })

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)

      // Retirer les écouteurs d'activité utilisateur
      activityEvents.forEach(event => {
        document.removeEventListener(event, handleUserActivity)
      })
    }
  }, [sendHeartbeat])

  // Tentative de reconnexion en cas de changement d'état réseau
  useEffect(() => {
    if (isNetworkOnline && !isConnected && socketRef.current) {
      socketRef.current.connect()
    }
  }, [isNetworkOnline, isConnected])

  useEffect(() => {
    if (!isAuthenticated || !user) {
      if (socketRef.current) {
        socketRef.current.disconnect()
        socketRef.current = null
        setIsConnected(false)
      }
      return
    }

    // Créer la connexion Socket.io
    const SOCKET_URL = process.env.NODE_ENV === 'production'
      ? 'https://chatv2.fsaidtoumani.live'
      : 'https://chatv2.fsaidtoumani.live' // Utiliser le tunnel même en développement

    const socket: SocketIOClient = io(SOCKET_URL, {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
      autoConnect: true,
      forceNew: true,
    })

    socketRef.current = socket

    // Événements de connexion
    socket.on('connect', () => {
      setIsConnected(true)
      console.log('Connecté au serveur Socket.io')

      // S'authentifier
      socket.emit('auth:connect', user.id)

      // Démarrer le système de heartbeat
      startHeartbeat()
    })

    socket.on('disconnect', () => {
      setIsConnected(false)
      console.log('Déconnecté du serveur Socket.io')

      // Arrêter le système de heartbeat
      stopHeartbeat()
    })

    // Événements de messages
    socket.on('message:new', (message) => {
      addMessage(message)

      // Si la conversation est active et que le message vient d'un autre utilisateur,
      // marquer immédiatement comme lu (temps réel)
      if (user && activeConversation === message.conversationId && message.senderId !== user.id) {
        // Mettre à jour le store localement pour feedback instantané
        markAsReadInStore(message.id)
        // Émettre l'évènement socket pour prévenir l'expéditeur
        socket.emit('message:read', message.id)
      }
    })

    socket.on('message:read', (messageId, readAt) => {
      // Mettre à jour le statut du message dans le store
      markAsReadInStore(messageId)
    })

    // Événements de frappe
    socket.on('typing:start', (userId, conversationId) => {
      setTyping(userId, conversationId, true)
    })

    socket.on('typing:stop', (userId, conversationId) => {
      setTyping(userId, conversationId, false)
    })

    // Événements de statut utilisateur
    socket.on('user:online', (userId) => {
      setUserOnline(userId, true)
    })

    socket.on('user:offline', (userId) => {
      setUserOnline(userId, false)
    })

    // Événement de mise à jour d'avatar
    socket.on('user:avatar-updated', (data) => {
      console.log('Avatar mis à jour pour:', data.userId)
      // TODO: Mettre à jour l'avatar dans le store des conversations
      // Pour l'instant, on peut forcer un rechargement des conversations
      if (user) {
        loadConversations(user.id)
      }
    })

    // Nettoyage
    return () => {
      stopHeartbeat()
      socket.disconnect()
      socketRef.current = null
      setIsConnected(false)
    }
  }, [isAuthenticated, user, addMessage, setTyping, setUserOnline, startHeartbeat, stopHeartbeat, loadConversations])

  // Fonctions utilitaires
  const sendMessage = (
    content: string,
    conversationId: string,
    replyToId?: string,
    type: 'TEXT' | 'IMAGE' | 'AUDIO' | 'VIDEO' = 'TEXT',
    metadata?: any
  ) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit('message:send', content, conversationId, replyToId, type, metadata)
    }
  }

  const markAsRead = (messageId: string) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit('message:read', messageId)
    }
  }

  const startTyping = (conversationId: string) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit('typing:start', conversationId)
    }
  }

  const stopTyping = (conversationId: string) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit('typing:stop', conversationId)
    }
  }

  const joinConversation = (conversationId: string) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit('conversation:join', conversationId)
    }
  }

  const leaveConversation = (conversationId: string) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit('conversation:leave', conversationId)
    }
  }

  return {
    socket: socketRef.current,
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