// Version temporaire sans socket.io-client pour les tests
import { useEffect, useState } from 'react'

// Types temporaires pour remplacer socket.io-client
type MockSocket = {
  emit: (event: string, ...args: unknown[]) => void
  on: (event: string, callback: (...args: unknown[]) => void) => void
  disconnect: () => void
}

export function useSocket() {
  const [isConnected, setIsConnected] = useState(false)

  // Mock socket pour les tests
  const mockSocket: MockSocket = {
    emit: (event: string, ...args: unknown[]) => {
      console.log(`🔄 [MOCK] Socket emit: ${event}`, args)
    },
    on: (event: string) => {
      console.log(`🔄 [MOCK] Socket on: ${event}`)
    },
    disconnect: () => {
      console.log('🔄 [MOCK] Socket disconnect')
      setIsConnected(false)
    }
  }

  // Simuler une connexion réussie pour les tests
  useEffect(() => {
    console.log('🔄 [MOCK] Simulation connexion Socket.io...')
    setTimeout(() => {
      setIsConnected(true)
      console.log('✅ [MOCK] Socket.io connecté (simulation)')
    }, 1000)
  }, [])

  const sendMessage = (content: string, conversationId: string) => {
    console.log(`💬 [MOCK] Envoi message: "${content}" dans ${conversationId}`)
  }

  const markAsRead = (messageId: string) => {
    console.log(`✓ [MOCK] Message lu: ${messageId}`)
  }

  const startTyping = (conversationId: string) => {
    console.log(`⌨️ [MOCK] Début frappe dans: ${conversationId}`)
  }

  const stopTyping = (conversationId: string) => {
    console.log(`⌨️ [MOCK] Fin frappe dans: ${conversationId}`)
  }

  const joinConversation = (conversationId: string) => {
    console.log(`🏠 [MOCK] Rejoindre conversation: ${conversationId}`)
  }

  const leaveConversation = (conversationId: string) => {
    console.log(`🚪 [MOCK] Quitter conversation: ${conversationId}`)
  }

  return {
    socket: mockSocket,
    isConnected,
    sendMessage,
    markAsRead,
    startTyping,
    stopTyping,
    joinConversation,
    leaveConversation,
  }
}

// Hook pour les indicateurs de frappe (version mock)
export function useTypingIndicator(conversationId: string) {
  const handleTyping = () => {
    console.log(`⌨️ [MOCK] Typing dans ${conversationId}`)
  }

  const handleStopTyping = () => {
    console.log(`⌨️ [MOCK] Stop typing dans ${conversationId}`)
  }

  return {
    handleTyping,
    handleStopTyping,
  }
}