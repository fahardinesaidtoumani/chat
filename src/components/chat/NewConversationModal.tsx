'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useChatStore } from '@/stores/chat'
import { useAuthStore } from '@/stores/auth'
import {
  XMarkIcon,
  MagnifyingGlassIcon,
  UserIcon
} from '@heroicons/react/24/outline'
import type { User } from '@/types'
import { Avatar } from '@/components/ui/Avatar'

interface NewConversationModalProps {
  isOpen: boolean
  onClose: () => void
}

interface SearchResult extends User {
  isContact?: boolean
}

export function NewConversationModal({ isOpen, onClose }: NewConversationModalProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<SearchResult[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [isCreating, setIsCreating] = useState(false)

  const { user } = useAuthStore()
  const { conversations, setActiveConversation, addConversation } = useChatStore()

  // Rechercher des utilisateurs
  const searchUsers = async (query: string) => {
    if (!query.trim()) {
      setSearchResults([])
      return
    }

    setIsSearching(true)
    try {
      const response = await fetch(`/api/users/search?q=${encodeURIComponent(query)}`)
      if (response.ok) {
        const users = await response.json()
        // Filtrer l'utilisateur actuel
        const filteredUsers = users.filter((u: User) => u.id !== user?.id)
        setSearchResults(filteredUsers)
      }
    } catch (error) {
      console.error('Erreur lors de la recherche:', error)
    } finally {
      setIsSearching(false)
    }
  }

  // Effet pour déclencher la recherche
  useEffect(() => {
    const timer = setTimeout(() => {
      searchUsers(searchQuery)
    }, 300)

    return () => clearTimeout(timer)
  }, [searchQuery])

  // Fermer et réinitialiser la modal
  const handleClose = () => {
    setSearchQuery('')
    setSearchResults([])
    onClose()
  }

  // Vérifier si une conversation directe existe déjà
  const getExistingDirectConversation = (targetUser: SearchResult) => {
    if (!user) return null

    return conversations.find(conv =>
      conv.type === 'DIRECT' &&
      conv.participants.length === 2 &&
      conv.participants.some(p => p.user.id === targetUser.id) &&
      conv.participants.some(p => p.user.id === user.id)
    )
  }

  // Démarrer une conversation directe existante ou nouvelle
  const startDirectConversation = async (targetUser: SearchResult) => {
    if (!user) return

    const existingConv = getExistingDirectConversation(targetUser)
    if (existingConv) {
      setActiveConversation(existingConv.id)
      handleClose()
      return
    }

    // Créer une nouvelle conversation directe
    setIsCreating(true)
    try {
      const response = await fetch('/api/conversations/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: 'DIRECT',
          participantIds: [user.id, targetUser.id]
        })
      })

      if (response.ok) {
        const conversation = await response.json()
        addConversation(conversation)
        setActiveConversation(conversation.id)
        handleClose()
      } else {
        console.error('Erreur lors de la création de la conversation')
      }
    } catch (error) {
      console.error('Erreur lors de la création:', error)
    } finally {
      setIsCreating(false)
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 bg-black bg-opacity-50 z-50"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed inset-4 sm:top-1/2 sm:left-1/2 sm:transform sm:-translate-x-1/2 sm:-translate-y-1/2 sm:inset-auto bg-white rounded-2xl shadow-2xl z-50 sm:w-full sm:max-w-md flex flex-col max-h-screen sm:max-h-[80vh] safe-area-top safe-area-bottom"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 sm:p-6 border-b border-gray-100 bg-white rounded-t-2xl">
              <h2 className="text-lg sm:text-xl font-semibold text-gray-900">
                Nouvelle conversation
              </h2>
              <button
                onClick={handleClose}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <XMarkIcon className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            {/* Contenu - scrollable */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 sm:space-y-6">
              {/* Recherche d'utilisateurs */}
              <div className="space-y-3">
                <label className="text-sm font-medium text-gray-700">
                  Rechercher une personne
                </label>
                <div className="relative">
                  <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Nom d'utilisateur..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent text-base"
                  />
                  {isSearching && (
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                      <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                    </div>
                  )}
                </div>
              </div>

              {/* Résultats de recherche */}
              {searchResults.length > 0 && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">
                    Résultats de recherche
                  </label>
                  <div className="max-h-60 overflow-y-auto space-y-1 border border-gray-200 rounded-xl p-2">
                    {searchResults.map((searchUser) => {
                      const existingConv = getExistingDirectConversation(searchUser)

                      return (
                        <div
                          key={searchUser.id}
                          className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg transition-colors"
                        >
                          <div className="flex items-center space-x-3 flex-1 min-w-0">
                            <Avatar user={searchUser} size="medium" />
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-gray-900 truncate">
                                {searchUser.displayName || searchUser.username}
                              </p>
                              <p className="text-sm text-gray-500 truncate">@{searchUser.username}</p>
                              {searchUser.isOnline && (
                                <span className="inline-flex items-center gap-1 text-xs text-green-600">
                                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                                  En ligne
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center space-x-2">
                            {existingConv ? (
                              <button
                                onClick={() => startDirectConversation(searchUser)}
                                className="px-4 py-2 text-sm bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors font-medium"
                                disabled={isCreating}
                              >
                                Ouvrir
                              </button>
                            ) : (
                              <button
                                onClick={() => startDirectConversation(searchUser)}
                                className="px-4 py-2 text-sm bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors font-medium"
                                disabled={isCreating}
                              >
                                {isCreating ? 'Création...' : 'Démarrer'}
                              </button>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Message d'aide */}
              {searchQuery && searchResults.length === 0 && !isSearching && (
                <div className="text-center py-8 text-gray-500">
                  <UserIcon className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p>Aucun utilisateur trouvé pour "{searchQuery}"</p>
                </div>
              )}

              {/* Message d'accueil */}
              {!searchQuery && searchResults.length === 0 && (
                <div className="text-center py-12 text-gray-500">
                  <MagnifyingGlassIcon className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                  <h3 className="font-medium text-gray-900 mb-2">
                    Rechercher une personne
                  </h3>
                  <p className="text-sm">
                    Tapez un nom d'utilisateur pour commencer une conversation
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
