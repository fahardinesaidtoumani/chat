'use client'

import { useState, useRef, useEffect, useMemo, useCallback } from 'react'
import { useChatStore } from '@/stores/chat'
import { useAuthStore } from '@/stores/auth'
import { useSocket, useTypingIndicator } from '@/hooks/useSocket'
import { useVoiceCall } from '@/contexts/VoiceCallContext'
import { ImageSelector } from './ImageSelector'
import { VoiceRecorder } from './VoiceRecorder'
import { ChatHeader } from './ChatHeader'
import { MessageList } from './MessageList'
import { MessageInput } from './MessageInput'

interface ChatWindowProps {
  conversationId: string
  isSidebarOpen: boolean
  onToggleSidebar: () => void
}

export function ChatWindow({ conversationId, isSidebarOpen, onToggleSidebar }: ChatWindowProps) {
  const [message, setMessage] = useState('')
  const [showImageSelector, setShowImageSelector] = useState(false)
  const [showVoiceRecorder, setShowVoiceRecorder] = useState(false)
  const [isViewingImage, setIsViewingImage] = useState(false)

  const messagesEndRef = useRef<HTMLDivElement>(null)

  const { user } = useAuthStore()
  const { messages, conversations } = useChatStore()
  const { sendMessage, joinConversation, leaveConversation } = useSocket()
  const { handleTyping, handleStopTyping } = useTypingIndicator(conversationId)
  const { initiateCall, isCallActive } = useVoiceCall()

  const conversationMessages = useMemo(() => messages[conversationId] || [], [messages, conversationId])

  const currentConversation = useMemo(() => {
    return conversations.find(conv => conv.id === conversationId)
  }, [conversations, conversationId])

  const otherParticipant = useMemo(() => {
    if (!currentConversation || !user) return null
    if (currentConversation.type !== 'DIRECT') return null
    return currentConversation.participants.find(p => p.user.id !== user.id)?.user
  }, [currentConversation, user])

  useEffect(() => {
    joinConversation(conversationId)
    return () => leaveConversation(conversationId)
  }, [conversationId, joinConversation, leaveConversation])

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [conversationMessages, scrollToBottom])

  const handleSendMessage = () => {
    if (!message.trim()) return
    sendMessage(message.trim(), conversationId)
    setMessage('')
    handleStopTyping()
    setTimeout(scrollToBottom, 100)
  }

  const handleSendImage = (imageUrl: string, metadata: { fileName: string; fileSize: number; mimeType: string }) => {
    sendMessage(imageUrl, conversationId, undefined, 'IMAGE', metadata)
    setTimeout(scrollToBottom, 100)
  }

  const handleSendVoice = (audioUrl: string, metadata: { fileName: string; fileSize: number; mimeType: string; duration: number }) => {
    sendMessage(audioUrl, conversationId, undefined, 'AUDIO', metadata)
    setShowVoiceRecorder(false)
    setTimeout(scrollToBottom, 100)
  }

  const handleInputChange = (value: string) => {
    setMessage(value)
    if (value.trim().length > 0) {
      handleTyping()
    } else {
      handleStopTyping()
    }
  }

  const handleStartCall = (type: 'voice' | 'video') => {
    if (!otherParticipant || isCallActive) return
    initiateCall(conversationId, otherParticipant, type)
  }

  return (
    <div className="chat-window">
      <ChatHeader
        conversation={currentConversation}
        otherParticipant={otherParticipant}
        isCallActive={isCallActive}
        onToggleSidebar={onToggleSidebar}
        onStartCall={handleStartCall}
      />

      <MessageList
        messages={conversationMessages}
        user={user}
        onImageViewerChange={setIsViewingImage}
      />

      <MessageInput
        message={message}
        onMessageChange={handleInputChange}
        onSendMessage={handleSendMessage}
        onShowImageSelector={() => setShowImageSelector(true)}
        onShowVoiceRecorder={() => setShowVoiceRecorder(true)}
      />

      <ImageSelector
        isVisible={showImageSelector}
        onImageSend={handleSendImage}
        onCancel={() => setShowImageSelector(false)}
      />

      <VoiceRecorder
        isVisible={showVoiceRecorder}
        onSend={handleSendVoice}
        onCancel={() => setShowVoiceRecorder(false)}
      />
    </div>
  )
}