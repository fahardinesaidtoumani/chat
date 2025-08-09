import { create } from 'zustand'
import { devtools, subscribeWithSelector } from 'zustand/middleware'
import type { ChatStore, Message, Conversation } from '@/types'
import { useAuthStore } from '@/stores/auth'

export const useChatStore = create<ChatStore>()(
  devtools(
    subscribeWithSelector((set, get) => ({
      conversations: [],
      activeConversation: null,
      messages: {},
      typingUsers: {},
      onlineUsers: new Set(),
      isLoadingConversations: false,

      // Charger les conversations depuis l'API
      loadConversations: async (userId: string) => {
        if (!userId) return;

        set({ isLoadingConversations: true });
        try {
          const response = await fetch(`/api/conversations?userId=${encodeURIComponent(userId)}`);
          if (response.ok) {
            const conversations = await response.json();
            set({ conversations });

            // Charger les messages pour chaque conversation
            conversations.forEach((conversation: Conversation) => {
              if (conversation.messages && conversation.messages.length > 0) {
                set((state) => ({
                  messages: {
                    ...state.messages,
                    [conversation.id]: conversation.messages
                  }
                }));
              }
            });
          }
        } catch (error) {
          console.error('Erreur lors du chargement des conversations:', error);
        } finally {
          set({ isLoadingConversations: false });
        }
      },

      setActiveConversation: async (conversationId: string | null) => {
        set({ activeConversation: conversationId })

        // Charger uniquement les derniers messages de la conversation et mettre à jour l'état de lecture
        if (conversationId) {
          try {
            const response = await fetch(`/api/messages?conversationId=${encodeURIComponent(conversationId)}&limit=20`)
            let loadedMessages: Message[] = []
            if (response.ok) {
              loadedMessages = await response.json()
              set((state) => ({
                messages: {
                  ...state.messages,
                  [conversationId]: loadedMessages
                }
              }))
            }

            // Mettre à jour lastReadAt côté serveur pour cette conversation et cet utilisateur
            const currentUserId = useAuthStore.getState().user?.id
            if (currentUserId) {
              fetch('/api/conversations/read', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ conversationId, userId: currentUserId })
              }).catch(() => { /* noop */ })
            }

            // Mettre à jour localement: marquer comme lus les messages reçus (pas les nôtres)
            const now = new Date()
            set((state) => {
              const currentMessages = loadedMessages.length > 0
                ? loadedMessages
                : (state.messages[conversationId] || [])

              const updatedMessages = currentMessages.map((msg) => {
                const isFromOtherUser = msg.senderId !== currentUserId
                if (isFromOtherUser) {
                  return { ...msg, status: 'READ', readAt: now }
                }
                return msg
              })

              // Remettre le compteur non lus à 0 pour cette conversation
              const updatedConversations = state.conversations.map((conv) =>
                conv.id === conversationId ? { ...conv, unreadCount: 0 } : conv
              )

              return {
                messages: {
                  ...state.messages,
                  [conversationId]: updatedMessages
                },
                conversations: updatedConversations
              }
            })
          } catch (error) {
            console.error('Erreur lors du chargement des messages:', error)
          }
        }
      },

      // Charger plus de messages (pagination)
      loadMoreMessages: async (conversationId: string) => {
        const state = get();
        const currentMessages = state.messages[conversationId] || [];
        if (currentMessages.length === 0) return;
        const oldest = currentMessages[0];
        try {
          const before = typeof oldest.createdAt === 'string' ? oldest.createdAt : oldest.createdAt.toISOString();
          const response = await fetch(`/api/messages?conversationId=${encodeURIComponent(conversationId)}&limit=15&before=${encodeURIComponent(before)}`);
          if (response.ok) {
            const moreMessages = await response.json();
            if (moreMessages.length > 0) {
              set((state) => ({
                messages: {
                  ...state.messages,
                  [conversationId]: [
                    ...moreMessages,
                    ...state.messages[conversationId]
                  ]
                }
              }));
            }
          }
        } catch (error) {
          console.error('Erreur lors du chargement de messages supplémentaires:', error);
        }
      },

      addConversation: (conversation: Conversation) => {
        set((state) => {
          // Éviter les doublons
          if (state.conversations.find(c => c.id === conversation.id)) {
            return state
          }

          return {
            conversations: [conversation, ...state.conversations].sort((a, b) =>
              new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
            )
          }
        })
      },

      addMessage: (message: Message) => {
        set((state) => {
          const conversationMessages = state.messages[message.conversationId] || []

          // Éviter les doublons
          if (conversationMessages.find(m => m.id === message.id)) {
            return state
          }

          return {
            messages: {
              ...state.messages,
              [message.conversationId]: [
                ...conversationMessages,
                message
              ].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
            }
          }
        })

        // Mettre à jour la conversation avec le dernier message et la trier
        set((state) => {
          // Trouver la conversation concernée
          const targetConv = state.conversations.find(c => c.id === message.conversationId)

          // Si la conversation n'existe pas, ne rien faire
          if (!targetConv) return state

          const currentUserId = useAuthStore.getState().user?.id
          const isFromOtherUser = message.senderId !== currentUserId
          const isActive = targetConv.id === state.activeConversation

          // Mettre à jour la conversation
          const updatedConv = {
            ...targetConv,
            lastMessage: message,
            updatedAt: message.createdAt,
            unreadCount: isActive ? 0 : (isFromOtherUser ? (targetConv.unreadCount + 1) : targetConv.unreadCount)
          }

          // Créer une nouvelle liste sans la conversation cible
          const otherConvs = state.conversations.filter(c => c.id !== message.conversationId)

          // Ajouter la conversation mise à jour et trier par date
          const sortedConversations = [updatedConv, ...otherConvs].sort((a, b) =>
            new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
          )

          return {
            conversations: sortedConversations
          }
        })
      },

      updateMessage: (message: Message) => {
        set((state) => ({
          messages: {
            ...state.messages,
            [message.conversationId]: (state.messages[message.conversationId] || []).map(m =>
              m.id === message.id ? message : m
            )
          }
        }))
      },

      markAsRead: (messageId: string) => {
        const now = new Date()
        set((state) => {
          const newMessages = { ...state.messages }

          Object.keys(newMessages).forEach(conversationId => {
            newMessages[conversationId] = newMessages[conversationId].map(msg =>
              msg.id === messageId ? { ...msg, status: 'READ', readAt: now } : msg
            )
          })

          return { messages: newMessages }
        })
      },

      setTyping: (userId: string, conversationId: string, isTyping: boolean) => {
        set((state) => {
          const currentTyping = state.typingUsers[conversationId] || []

          if (isTyping) {
            if (!currentTyping.includes(userId)) {
              return {
                typingUsers: {
                  ...state.typingUsers,
                  [conversationId]: [...currentTyping, userId]
                }
              }
            }
          } else {
            return {
              typingUsers: {
                ...state.typingUsers,
                [conversationId]: currentTyping.filter(id => id !== userId)
              }
            }
          }

          return state
        })
      },

      setUserOnline: (userId: string, isOnline: boolean) => {
        set((state) => {
          // Mettre à jour l'ensemble des utilisateurs en ligne
          const newOnlineUsers = new Set(state.onlineUsers)

          if (isOnline) {
            newOnlineUsers.add(userId)
          } else {
            newOnlineUsers.delete(userId)
          }

          // Mettre à jour l'état en ligne dans les conversations
          const updatedConversations = state.conversations.map(conv => {
            const updatedParticipants = conv.participants.map(participant => {
              if (participant.user.id === userId) {
                return {
                  ...participant,
                  user: {
                    ...participant.user,
                    isOnline
                  }
                }
              }
              return participant
            })

            return {
              ...conv,
              participants: updatedParticipants
            }
          })

          return {
            onlineUsers: newOnlineUsers,
            conversations: updatedConversations
          }
        })
      },

      // Fonction pour vérifier et mettre à jour le statut de tous les utilisateurs
      updateAllUsersStatus: async () => {
        const { conversations } = get()

        // Récupérer tous les utilisateurs uniques des conversations
        const userIds = new Set<string>()
        conversations.forEach(conv => {
          conv.participants.forEach(participant => {
            userIds.add(participant.user.id)
          })
        })

        // Vérifier le statut de chaque utilisateur
        for (const userId of userIds) {
          try {
            const response = await fetch(`/api/users/status?userId=${encodeURIComponent(userId)}`)
            if (response.ok) {
              const userData = await response.json()
              // Mettre à jour le statut via la fonction existante
              get().setUserOnline(userId, userData.isOnline)
            }
          } catch (error) {
            console.error(`Erreur lors de la vérification du statut pour ${userId}:`, error)
          }
        }
      },
    })),
    {
      name: 'chat-store',
    }
  )
)