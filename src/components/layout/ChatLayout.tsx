'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useSocket } from '@/hooks/useSocket'
import { useChatStore } from '@/stores/chat'
import { useAuthStore } from '@/stores/auth'
import { ConversationList } from '@/components/chat/ConversationList'
import { ChatWindow } from '@/components/chat/ChatWindow'
import { NewConversationModal } from '@/components/chat/NewConversationModal'
import VoiceCallPopup from '@/components/chat/VoiceCallPopup'
import VideoCallOverlay from '@/components/chat/VideoCallOverlay'
import { UserMenu } from '@/components/layout/UserMenu'
import { ConnectionStatus } from '@/components/layout/ConnectionStatus'
import {
  XMarkIcon,
  UserGroupIcon,
  ChatBubbleLeftRightIcon
} from '@heroicons/react/24/outline'

export function ChatLayout() {
  const [isMobile, setIsMobile] = useState(false)
  const [showNewConversationModal, setShowNewConversationModal] = useState(false)

  const { user, logout } = useAuthStore()
  const { activeConversation, setActiveConversation, loadConversations } = useChatStore()
  const { isConnected } = useSocket()

  useEffect(() => {
    if (user?.id) {
      loadConversations(user.id)
    }
  }, [user, loadConversations])

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768)
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  const showSidebar = !isMobile || (isMobile && !activeConversation);
  const showChat = !isMobile || (isMobile && activeConversation);

  const sidebarVariants = {
    open: { x: 0 },
    closed: { x: '-100%' },
  }

  const chatVariants = {
    open: { x: 0 },
    closed: { x: '100%' },
  }

  return (
    <div className="chat-layout">
      <AnimatePresence>
        {showSidebar && (
          <motion.aside
            key="sidebar"
            className="sidebar"
            initial={isMobile ? { x: '-100%' } : { x: 0 }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          >
             <div className="flex items-center justify-between p-4 border-b border-white/10">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                  <ChatBubbleLeftRightIcon className="w-5 h-5 text-white" />
                </div>
                <h1 className="text-xl font-bold text-white">C-FhrCr@</h1>
              </div>
              <ConnectionStatus isConnected={isConnected} />
            </div>

            <div className="p-4 border-b border-white/10">
              <UserMenu user={user!} onLogout={logout} />
            </div>

            <ConversationList />

            <div className="p-4 mt-auto border-t border-white/10">
              <button
                className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors"
                onClick={() => setShowNewConversationModal(true)}
              >
                <UserGroupIcon className="w-5 h-5" />
                Nouvelle conversation
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      <main className="main-content">
        <AnimatePresence>
          {showChat && (
            <motion.div
              key={activeConversation || 'empty'}
              className="absolute inset-0 h-full w-full"
              initial={isMobile ? { x: '100%' } : { x: 0 }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            >
              {activeConversation ? (
                <ChatWindow
                  key={activeConversation}
                  conversationId={activeConversation}
                  isSidebarOpen={showSidebar}
                  onToggleSidebar={() => setActiveConversation(null)}
                />
              ) : (
                <div className="h-full flex items-center justify-center bg-transparent">
                  <div className="text-center">
                    <ChatBubbleLeftRightIcon className="w-16 h-16 text-gray-500 mx-auto mb-4" />
                    <h2 className="text-2xl font-semibold text-white mb-2">
                      Bienvenue
                    </h2>
                    <p className="text-gray-400">
                      Sélectionnez une conversation pour commencer.
                    </p>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <NewConversationModal
        isOpen={showNewConversationModal}
        onClose={() => setShowNewConversationModal(false)}
      />

      <VoiceCallPopup />
      <VideoCallOverlay />
    </div>
  )
}