'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { useChatStore } from '@/stores/chat'
import { useAuthStore } from '@/stores/auth'
import { MagnifyingGlassIcon, PlusIcon } from '@heroicons/react/24/outline'
import type { Conversation } from '@/types'
import { Avatar } from '@/components/ui/Avatar'

export function ConversationList() {
  const [searchQuery, setSearchQuery] = useState('')
  const { conversations, setActiveConversation, activeConversation, isLoadingConversations } = useChatStore()
  const { user } = useAuthStore()

  // Filtrer les conversations selon la recherche
  const filteredConversations = conversations.filter(conv =>
    conv.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    conv.participants.some(p =>
      p.user.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.user.displayName?.toLowerCase().includes(searchQuery.toLowerCase())
    )
  )

  // Format de la date du dernier message
  const formatTime = (date: Date) => {
    const now = new Date()
    const diff = now.getTime() - date.getTime()

    if (diff < 60000) return 'maintenant'
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m`
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h`
    if (diff < 604800000) return `${Math.floor(diff / 86400000)}j`

    return date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })
  }

  // Obtenir l'autre participant dans une conversation directe
  const getOtherParticipant = (conv: Conversation) => {
    if (conv.type !== 'DIRECT') return null
    return conv.participants.find((p) => p.user.id !== user?.id)?.user || null
  }

  // Obtenir le nom d'affichage de la conversation
  const getConversationName = (conv: Conversation) => {
    if (conv.type === 'GROUP') {
      return conv.name || 'Groupe sans nom'
    }

    // Pour une conversation directe
    const otherParticipant = getOtherParticipant(conv)
    return otherParticipant?.displayName || otherParticipant?.username || 'Utilisateur'
  }

  return (
    <div className="h-full flex flex-col">
      {/* Barre de recherche */}
      <div className="p-4 border-b border-gray-100">
        <div className="relative">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Rechercher des conversations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Liste des conversations */}
      <div className="flex-1 overflow-y-auto">
        {isLoadingConversations ? (
          <div className="p-8 text-center">
            <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-600">Chargement des conversations...</p>
          </div>
        ) : filteredConversations.length === 0 ? (
          <div className="p-8 text-center">
            {conversations.length === 0 ? (
              <div className="space-y-4">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto">
                  <PlusIcon className="w-8 h-8 text-gray-400" />
                </div>
                <div>
                  <h3 className="font-medium text-gray-900 mb-2">
                    Aucune conversation
                  </h3>
                  <p className="text-sm text-gray-600">
                    Commencez une nouvelle conversation pour démarrer
                  </p>
                </div>
              </div>
            ) : (
              <div>
                <h3 className="font-medium text-gray-900 mb-2">
                  Aucun résultat
                </h3>
                <p className="text-sm text-gray-600">
                  Essayez avec un autre terme de recherche
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-1 p-2">
            {filteredConversations.map((conversation) => (
              <motion.button
                key={conversation.id}
                onClick={() => setActiveConversation(conversation.id)}
                className={`conversation-item w-full text-left p-3 mb-2 rounded-xl border ${activeConversation === conversation.id
                  ? 'bg-blue-50 border-blue-200'
                  : 'border-gray-200 hover:bg-gray-50'
                  }`}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
              >
                <div className="flex items-center space-x-3">
                  {/* Avatar */}
                  <div className="relative">
                    {conversation.type === 'GROUP' ? (
                      <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white font-semibold text-lg">
                        {conversation.name?.[0]?.toUpperCase() || 'G'}
                      </div>
                    ) : (
                      <Avatar
                        user={getOtherParticipant(conversation) || { username: 'Utilisateur', displayName: 'Utilisateur' }}
                        size="medium"
                      />
                    )}
                    {/* Indicateur de statut en ligne */}
                    {conversation.type === 'DIRECT' && (() => {
                      const otherParticipant = conversation.participants.find(p => p.user.id !== user?.id)
                      return (
                        <div className={`absolute -bottom-1 -right-1 status-indicator ${otherParticipant?.user.isOnline
                          ? 'status-online'
                          : 'status-offline bg-red-500'
                          }`}></div>
                      )
                    })()}
                  </div>

                  {/* Informations de la conversation */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <h3 className={`truncate ${conversation.unreadCount > 0 ? 'font-bold text-gray-900' : 'font-semibold text-gray-900'}`}>
                        {getConversationName(conversation)}
                      </h3>
                      {conversation.lastMessage && (
                        <span className="text-xs text-gray-500">
                          {formatTime(new Date(conversation.lastMessage.createdAt))}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between">
                      <p className={`text-sm truncate ${conversation.unreadCount > 0 ? 'font-bold text-gray-900' : 'text-gray-600'}`}>
                        {conversation.lastMessage?.content
                          ? (conversation.lastMessage.content.length > 9
                            ? `${conversation.lastMessage.content.substring(0, 9)}...`
                            : conversation.lastMessage.content)
                          : 'Aucun message'}
                      </p>

                      {/* Badge de messages non lus */}
                      {conversation.unreadCount > 0 && (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          className="bg-blue-600 text-white text-xs rounded-full px-2 py-1 min-w-[24px] text-center font-bold ml-2"
                        >
                          {conversation.unreadCount > 99 ? '99+' : conversation.unreadCount}
                        </motion.div>
                      )}
                    </div>
                  </div>
                </div>
              </motion.button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}