import { create } from 'zustand'
import { devtools, subscribeWithSelector } from 'zustand/middleware'
import type { ChatStore, Message, Conversation } from '@/types'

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

        // Charger uniquement les 15 derniers messages de la conversation
        if (conversationId) {
          try {
            const response = await fetch(`/api/messages?conversationId=${encodeURIComponent(conversationId)}&limit=20`);
            if (response.ok) {
              const messages = await response.json();
              set((state) => ({
                messages: {
                  ...state.messages,
                  [conversationId]: messages
                }
              }));
            }
          } catch (error) {
            console.error("Erreur lors du chargement des messages:", error);
          }

          // Marquer les messages comme lus quand on ouvre une conversation
          const messages = get().messages[conversationId] || []
          const unreadMessages = messages.filter(msg => !msg.readAt && msg.senderId !== get().messages[conversationId]?.[0]?.senderId)

          unreadMessages.forEach(msg => {
            fetch('/api/messages/read', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ messageId: msg.id })
            })
          })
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
          const targetConv = state.conversations.find(c => c.id === message.conversationId);

          // Si la conversation n'existe pas, ne rien faire
          if (!targetConv) return state;

          // Mettre à jour la conversation
          const updatedConv = {
            ...targetConv,
            lastMessage: message,
            updatedAt: message.createdAt,
            unreadCount: targetConv.id === state.activeConversation ? 0 : targetConv.unreadCount + 1
          };

          // Créer une nouvelle liste sans la conversation cible
          const otherConvs = state.conversations.filter(c => c.id !== message.conversationId);

          // Ajouter la conversation mise à jour et trier par date
          const sortedConversations = [updatedConv, ...otherConvs].sort((a, b) =>
            new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
          );

          return {
            conversations: sortedConversations
          };
        });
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