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
  Bars3Icon,
  XMarkIcon,
  UserGroupIcon,
  ChatBubbleLeftRightIcon
} from '@heroicons/react/24/outline'

export function ChatLayout() {
  const [showSidebar, setShowSidebar] = useState(true)
  const [isMobile, setIsMobile] = useState(false)
  const [showNewConversationModal, setShowNewConversationModal] = useState(false)

  const { user, logout } = useAuthStore()
  const { activeConversation, loadConversations, isLoadingConversations, conversations } = useChatStore()
  const { isConnected } = useSocket()

  // Charger les conversations au démarrage
  useEffect(() => {
    if (user && user.id) {
      loadConversations(user.id);
    }
  }, [user, loadConversations]);

  // Recharger les conversations si elles sont vides après connexion
  useEffect(() => {
    if (isConnected && user && user.id && conversations.length === 0 && !isLoadingConversations) {
      console.log('[ChatLayout] Rechargement des conversations après connexion')
      const timer = setTimeout(() => {
        loadConversations(user.id);
      }, 1000)

      return () => clearTimeout(timer)
    }
  }, [isConnected, user, conversations.length, isLoadingConversations, loadConversations])

  // Détecter si on est sur mobile
  useEffect(() => {
    const checkMobile = () => {
      const isMobileView = window.innerWidth < 768
      setIsMobile(isMobileView)

      // Sur desktop, toujours montrer la sidebar
      if (!isMobileView) {
        setShowSidebar(true)
      }
    }

    // Vérification initiale
    checkMobile()

    // Mettre à jour lors du redimensionnement de la fenêtre
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  // Sur mobile, fermer la sidebar quand on sélectionne une conversation
  useEffect(() => {
    if (isMobile && activeConversation) {
      setShowSidebar(false)
    }
  }, [activeConversation, isMobile])

  return (
    <div className="chat-container flex bg-gray-100/70">
      {/* Sidebar - Liste des conversations */}
      <AnimatePresence>
        {(showSidebar || !isMobile) && (
          <motion.aside
            initial={isMobile ? { x: -320 } : false}
            animate={{ x: 0 }}
            exit={isMobile ? { x: -320 } : {}}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className={`
              bg-gray-100/70 flex flex-col rounded-2xl m-3 backdrop-blur-lg
              ${isMobile
                ? 'absolute top-0 left-0 h-[calc(100%-24px)] w-80 z-20'
                : 'relative w-80'
              }
            `}
            style={{
              boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.1)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              borderColor: 'rgba(209, 213, 219, 0.5)',
              backgroundColor: 'rgba(240, 242, 245, 0.7)',
              overflow: 'hidden'
            }}
          >
            {/* Header sidebar */}
            <div className="flex items-center justify-between p-4 border-b border-gray-100/50">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                  <ChatBubbleLeftRightIcon className="w-5 h-5 text-white" />
                </div>
                <h1 className="text-xl font-bold text-gray-900">C-FhrCr@</h1>
              </div>

              <div className="flex items-center space-x-2">
                <ConnectionStatus isConnected={isConnected} />
                {isMobile && (
                  <button
                    onClick={() => setShowSidebar(false)}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <XMarkIcon className="w-5 h-5 text-gray-600" />
                  </button>
                )}
              </div>
            </div>

            {/* Profil utilisateur */}
            <div className="p-4 border-b border-gray-100">
              <UserMenu user={user!} onLogout={logout} />
            </div>

            {/* Liste des conversations */}
            <div className="flex-1 overflow-hidden">
              <ConversationList />
            </div>

            {/* Actions rapides */}
            <div className="p-4 border-t border-gray-100">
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

      {/* Zone de chat principale */}
      <main className="flex-1 flex flex-col">
        {/* Fenêtre de chat */}
        <div className="flex-1">
          {activeConversation ? (
            <ChatWindow
              conversationId={activeConversation}
              showNavButton={isMobile && !showSidebar}
              onNavButtonClick={() => setShowSidebar(true)}
              isSidebarVisible={showSidebar && isMobile}
            />
          ) : (
            <div className="h-full flex items-center justify-center bg-gray-50">
              <div className="text-center space-y-4 max-w-md mx-auto p-8">
                <div className="w-20 h-20 bg-gray-200 rounded-full flex items-center justify-center mx-auto">
                  <ChatBubbleLeftRightIcon className="w-10 h-10 text-gray-400" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 mb-2">
                    Bienvenue dans Chat FhrCreate
                  </h2>
                  <p className="text-gray-600">
                    Sélectionnez une conversation ou commencez une nouvelle discussion
                  </p>
                </div>
                <button
                  onClick={() => setShowSidebar(true)}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
                >
                  {isMobile && <Bars3Icon className="w-5 h-5" />}
                  {!isMobile && <UserGroupIcon className="w-5 h-5" />}
                  {isMobile ? 'Afficher les conversations' : 'Voir les conversations'}
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Overlay mobile pour fermer la sidebar */}
      {isMobile && showSidebar && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setShowSidebar(false)}
          className="fixed inset-0 bg-black bg-opacity-20 z-10"
        />
      )}

      {/* Modal de nouvelle conversation */}
      <NewConversationModal
        isOpen={showNewConversationModal}
        onClose={() => setShowNewConversationModal(false)}
      />

      {/* UI appels */}
      <VoiceCallPopup />
      <VideoCallOverlay />
    </div>
  )
}