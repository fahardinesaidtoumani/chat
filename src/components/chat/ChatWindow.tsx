'use client'

import { useState, useRef, useEffect, useMemo, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useChatStore } from '@/stores/chat'
import { useAuthStore } from '@/stores/auth'
import { useSocket, useTypingIndicator } from '@/hooks/useSocket'
import { useVoiceCall } from '@/contexts/VoiceCallContext'
import { MessageBubble } from './MessageBubble'
import { TypingIndicator } from './TypingIndicator'
import { ImageSelector } from './ImageSelector'
import { VoiceRecorder } from './VoiceRecorder'
import { PaperAirplaneIcon, PlusIcon, Bars3Icon, PhotoIcon, PhoneIcon, MicrophoneIcon, VideoCameraIcon } from '@heroicons/react/24/outline'

interface ChatWindowProps {
  conversationId: string
  showNavButton?: boolean
  onNavButtonClick?: () => void
  isSidebarVisible?: boolean
}

export function ChatWindow({ conversationId, showNavButton = false, onNavButtonClick, isSidebarVisible = false }: ChatWindowProps) {
  const [message, setMessage] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [isUserTyping, setIsUserTyping] = useState(false)
  const [showImageSelector, setShowImageSelector] = useState(false)
  const [showVoiceRecorder, setShowVoiceRecorder] = useState(false)
  const [isViewingImage, setIsViewingImage] = useState(false)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  // Ajout d'une référence pour stocker la hauteur de la zone des messages pendant la saisie
  const scrollHeightBeforeTyping = useRef<number | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const messagesContainerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  const { user } = useAuthStore()
  const { messages, typingUsers, conversations, updateAllUsersStatus } = useChatStore()
  const { sendMessage, joinConversation, leaveConversation, markAsRead } = useSocket()
  const { handleTyping, handleStopTyping } = useTypingIndicator(conversationId)
  const { initiateCall, isCallActive } = useVoiceCall()

  const conversationMessages = useMemo(() => messages[conversationId] || [], [messages, conversationId])
  const typingUserIds = typingUsers[conversationId] || []

  // Filtrer les utilisateurs qui tapent pour exclure l'utilisateur actuel
  const otherTypingUserIds = useMemo(() => {
    return typingUserIds.filter(userId => userId !== user?.id)
  }, [typingUserIds, user?.id])

  // Récupérer les infos de la conversation actuelle
  const currentConversation = useMemo(() => {
    return conversations.find(conv => conv.id === conversationId)
  }, [conversations, conversationId])

  // Récupérer l'autre participant dans une conversation directe
  const otherParticipant = useMemo(() => {
    if (!currentConversation || !user) return null
    if (currentConversation.type !== 'DIRECT') return null

    const participant = currentConversation.participants.find(p => p.user.id !== user.id)?.user

    // Debug temporaire
    // console.log('[ChatWindow Debug]', {
    //   currentConversation: currentConversation?.type,
    //   participantFound: !!participant,
    //   participantName: participant?.username,
    //   isOnline: participant?.isOnline,
    //   conversationId,
    //   participantsCount: currentConversation?.participants?.length,
    //   allParticipants: currentConversation?.participants?.map(p => ({
    //     id: p.user.id,
    //     username: p.user.username,
    //     isMe: p.user.id === user?.id
    //   }))
    // });

    return participant
  }, [currentConversation, user, conversationId])

  // Rejoindre la conversation au montage
  useEffect(() => {
    joinConversation(conversationId)
    return () => leaveConversation(conversationId)
  }, [conversationId, joinConversation, leaveConversation])

  // 🛑 Cleanup du timeout de saisie
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  // Mettre à jour les statuts utilisateur au chargement
  useEffect(() => {
    if (updateAllUsersStatus) {
      updateAllUsersStatus()
    }
  }, [conversationId, updateAllUsersStatus])

  // S'assurer que les données de conversation sont complètes
  useEffect(() => {
    const timer = setTimeout(() => {
      // Si on n'a pas de currentConversation ou otherParticipant après 2 secondes, recharger
      if (!currentConversation || !otherParticipant) {
        console.log('[ChatWindow] Rechargement des conversations - données incomplètes')
        if (user?.id && updateAllUsersStatus) {
          updateAllUsersStatus()
        }
      }
    }, 2000)

    return () => clearTimeout(timer)
  }, [currentConversation, otherParticipant, user, updateAllUsersStatus])

  // Vérifier si on est en bas de la conversation - AMÉLIORÉ
  const isAtBottom = useCallback(() => {
    if (!messagesContainerRef.current) return true;

    const { scrollTop, scrollHeight, clientHeight } = messagesContainerRef.current;
    // Seuil plus strict pour éviter le scroll intempestif
    return scrollHeight - scrollTop - clientHeight < 50;
  }, []);

  // Scroll automatique vers le bas amélioré - FIXÉ pour éviter le scroll vers le haut
  const scrollToBottom = useCallback((force = false) => {
    // Si force=true, ignorer le blocage de scroll pendant la saisie
    if (!force && isUserTyping) {
      console.log('[Scroll] Bloqué car utilisateur en train de taper');
      return;
    }

    if (!messagesEndRef.current || !messagesContainerRef.current) return;

    // Vérifier si l'utilisateur était proche du bas avant de scroller
    const wasNearBottom = isAtBottom();

    if (wasNearBottom || force) {
      // Utiliser scrollIntoView avec plus de protection
      try {
        // Sauvegarder la position actuelle pour éviter les sauts
        const currentScrollPosition = messagesContainerRef.current.scrollTop;

        messagesEndRef.current.scrollIntoView({
          behavior: force ? 'auto' : 'smooth', // Comportement plus direct si forcé
          block: 'end',
          inline: 'nearest'
        });

        // Si on est en train de taper et que le scroll a changé drastiquement, restaurer
        if (isUserTyping && !force && Math.abs(currentScrollPosition - messagesContainerRef.current.scrollTop) > 100) {
          messagesContainerRef.current.scrollTop = currentScrollPosition;
        }
      } catch (err) {
        console.error('[Scroll] Erreur lors du scroll:', err);
      }
    }
  }, [isUserTyping, isAtBottom]);

  // Scroll automatique uniquement quand on REÇOIT de nouveaux messages - CORRIGÉ
  useEffect(() => {
    if (conversationMessages.length > 0) {
      const lastMessage = conversationMessages[conversationMessages.length - 1];

      // Scroll SEULEMENT si :
      // 1. C'est un message d'un autre utilisateur  
      // 2. C'est un message récent (moins de 3 secondes)
      // 3. L'utilisateur était proche du bas
      // 4. Ce n'est PAS un chargement de pagination (messages plus anciens)
      const isRecentMessage = Date.now() - new Date(lastMessage.createdAt).getTime() < 3000;
      const isFromOtherUser = lastMessage.senderId !== user?.id;

      // Ne pas scroller si on charge des messages plus anciens (pagination)
      if (!isLoadingMore && isFromOtherUser) {
        // Si on est en bas et message récent, scroll doux
        if (isRecentMessage && isAtBottom()) {
          setTimeout(scrollToBottom, 100)
        } else {
          // Sinon forcer le scroll pour "faire remonter" le message reçu
          setTimeout(() => scrollToBottom(true), 100)
        }
      }

      // Si la conversation est active, marquer immédiatement comme lus les messages non lus reçus
      if (currentConversation) {
        const unreadFromOthers = conversationMessages.filter((m) => m.senderId !== user?.id && !m.readAt)
        if (unreadFromOthers.length > 0) {
          // Emettre un read pour chacun (évite d'avoir un bulk pour l'instant)
          unreadFromOthers.forEach((m) => markAsRead(m.id))
        }
      }
    }
  }, [conversationMessages.length, user?.id, scrollToBottom, isLoadingMore]); // Ajout isLoadingMore pour éviter scroll pendant pagination

  // Scroll lors du changement de conversation - FORCÉ
  useEffect(() => {
    // Forcer le scroll lors du changement de conversation
    const timer = setTimeout(() => scrollToBottom(true), 200);
    return () => clearTimeout(timer);
  }, [conversationId, scrollToBottom]);

  // Envoyer un message - CORRIGÉ pour éviter le scroll vers le haut
  const handleSendMessage = useCallback(() => {
    if (!message.trim()) return;

    // Débloquer le scroll car l'envoi est une action légitime
    setIsUserTyping(false);
    scrollHeightBeforeTyping.current = null; // Réinitialiser la référence de hauteur
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    sendMessage(message.trim(), conversationId);
    setMessage('');
    setIsTyping(false);
    handleStopTyping();

    // FORCER le scroll après envoi (action légitime) - utiliser 'auto' pour plus de fiabilité
    setTimeout(() => {
      if (!messagesEndRef.current) return;
      messagesEndRef.current.scrollIntoView({
        behavior: 'auto', // Changé à 'auto' pour plus de fiabilité
        block: 'end',
        inline: 'nearest'
      });
    }, 100);

    inputRef.current?.focus();
  }, [message, conversationId, sendMessage, setMessage, setIsTyping, handleStopTyping]);

  // Envoyer une image - CORRIGÉ
  const handleSendImage = useCallback((imageUrl: string, metadata: { fileName: string; fileSize: number; mimeType: string }) => {
    sendMessage(imageUrl, conversationId, undefined, 'IMAGE', metadata);

    // UN SEUL scroll après envoi d'image
    setTimeout(scrollToBottom, 100);
  }, [conversationId, scrollToBottom, sendMessage]);

  // Envoyer un message vocal
  const handleSendVoice = useCallback((audioUrl: string, metadata: { fileName: string; fileSize: number; mimeType: string; duration: number }) => {
    sendMessage(audioUrl, conversationId, undefined, 'AUDIO', metadata);
    setShowVoiceRecorder(false);

    // Scroll après envoi du message vocal
    setTimeout(scrollToBottom, 100);
  }, [conversationId, scrollToBottom, sendMessage]);

  // Gérer la saisie avec suivi de l'état de frappe - OPTIMISÉ + ANTI-SCROLL
  const handleInputChange = useCallback((value: string) => {
    setMessage(value);

    // Capture la hauteur actuelle de la zone de messages lors de la première frappe
    if (!isUserTyping && messagesContainerRef.current && scrollHeightBeforeTyping.current === null) {
      scrollHeightBeforeTyping.current = messagesContainerRef.current.scrollHeight;
    }

    // Flag pour bloquer le scroll pendant la saisie
    setIsUserTyping(true);

    // Debounce pour arrêter le flag (1.5 secondes sans saisie)
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    typingTimeoutRef.current = setTimeout(() => {
      setIsUserTyping(false);
      scrollHeightBeforeTyping.current = null; // Réinitialiser la référence de hauteur
      console.log('[Scroll] Déblocage après arrêt de saisie');
    }, 1500); // Augmentation du délai pour plus de stabilité

    // Optimisation : éviter les re-renders inutiles
    const isCurrentlyTyping = value.trim().length > 0;

    if (isTyping !== isCurrentlyTyping) {
      setIsTyping(isCurrentlyTyping);

      if (isCurrentlyTyping) {
        handleTyping();
      } else {
        handleStopTyping();
      }
    }
  }, [isTyping, isUserTyping, setMessage, setIsTyping, handleTyping, handleStopTyping]);

  // Gérer la touche Entrée
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  // Initier un appel vocal
  const handleStartCall = async () => {
    if (!otherParticipant || isCallActive) return;

    try {
      console.log('[ChatWindow] Initiation d\'un appel vocal avec:', otherParticipant.username);
      await initiateCall(conversationId, otherParticipant, 'voice');
    } catch (error) {
      console.error('[ChatWindow] Erreur lors de l\'initiation de l\'appel:', error);
      alert('Impossible d\'initier l\'appel: ' + (error as Error).message);
    }
  };

  // Initier un appel vidéo
  const handleStartVideoCall = async () => {
    if (!otherParticipant || isCallActive) return;

    try {
      console.log('[ChatWindow] Initiation d\'un appel vidéo avec:', otherParticipant.username);
      await initiateCall(conversationId, otherParticipant, 'video');
    } catch (error) {
      console.error('[ChatWindow] Erreur lors de l\'initiation de l\'appel vidéo:', error);
      alert('Impossible d\'initier l\'appel vidéo: ' + (error as Error).message);
    }
  };

  return (
    <div className={`h-full flex flex-col ${isSidebarVisible ? 'sidebar-visible' : ''}`}>
      {/* En-tête fixe - simple et efficace */}
      <AnimatePresence>
        {!isSidebarVisible && !isViewingImage && (
          <motion.div
            className="fixed top-0 left-0 right-0 z-50 border-b border-gray-200/30 rounded-2xl backdrop-blur-lg bg-white/30 dark:bg-gray-900/30 shadow-lg"
            style={{
              top: 'max(4px, env(safe-area-inset-top))',
              paddingLeft: 'max(8px, env(safe-area-inset-left))',
              paddingRight: 'max(8px, env(safe-area-inset-right))',
              paddingTop: '8px',
              paddingBottom: '8px',
              boxShadow: '0 4px 16px 0 rgba(31, 38, 135, 0.07)',
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
              border: '1px solid rgba(255, 255, 255, 0.18)',
              margin: '0 6px'
            }}
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
          >
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center space-x-3">
                {showNavButton && (
                  <button
                    onClick={onNavButtonClick}
                    className="p-2 bg-blue-100 hover:bg-blue-200 rounded-full transition-colors mr-1"
                    aria-label="Ouvrir la navigation"
                  >
                    <Bars3Icon className="w-5 h-5 text-blue-600" />
                  </button>
                )}
                <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center text-white font-semibold relative">
                  {otherParticipant ? (
                    otherParticipant.avatar ? (
                      <img
                        src={otherParticipant.avatar}
                        alt="Avatar"
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      (otherParticipant.displayName || otherParticipant.username)[0]?.toUpperCase()
                    )
                  ) : (
                    currentConversation?.name?.[0]?.toUpperCase() || 'C'
                  )}
                  {/* Point de statut en ligne */}
                  {otherParticipant && (
                    <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white ${otherParticipant.isOnline ? 'bg-green-500' : 'bg-red-400'
                      }`}></div>
                  )}
                </div>
                <div>
                  <h2 className="font-medium text-gray-900">
                    {otherParticipant ? (
                      otherParticipant.displayName || otherParticipant.username
                    ) : (
                      currentConversation?.name || 'Conversation'
                    )}
                  </h2>
                  {/* Indicateur de frappe dans l'en-tête */}
                  {otherTypingUserIds.length > 0 && (
                    <div className="flex items-center space-x-1 mt-1">
                      <div className="flex space-x-1">
                        <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                        <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                        <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                      </div>
                      <span className="text-xs text-blue-600">écrit...</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Boutons d'action dans le header */}
              {/* Debug temporaire - Affichage forcé pour voir le problème */}
              <div className="flex items-center space-x-2">


                {/* Bouton d'appel vocal - Toujours visible pour debug */}
                <motion.button
                  onClick={handleStartCall}
                  disabled={isCallActive || (!otherParticipant || currentConversation?.type !== 'DIRECT')}
                  className={`p-2 rounded-full transition-colors ${!otherParticipant || currentConversation?.type !== 'DIRECT'
                    ? 'bg-red-100 text-red-400 cursor-not-allowed'
                    : isCallActive
                      ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                      : (otherParticipant.isOnline || otherParticipant.isOnline === undefined)
                        ? 'bg-green-100 hover:bg-green-200 text-green-600'
                        : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    }`}
                  whileHover={otherParticipant && currentConversation?.type === 'DIRECT' && !isCallActive && (otherParticipant.isOnline || otherParticipant.isOnline === undefined) ? { scale: 1.05 } : {}}
                  whileTap={otherParticipant && currentConversation?.type === 'DIRECT' && !isCallActive && (otherParticipant.isOnline || otherParticipant.isOnline === undefined) ? { scale: 0.95 } : {}}
                  title={
                    !otherParticipant
                      ? 'Pas d\'autre participant'
                      : currentConversation?.type !== 'DIRECT'
                        ? 'Pas une conversation directe'
                        : isCallActive
                          ? 'Appel en cours'
                          : otherParticipant.isOnline === false
                            ? 'Utilisateur hors ligne'
                            : otherParticipant.isOnline === undefined
                              ? 'Vérification du statut...'
                              : 'Démarrer un appel vocal'
                  }
                >
                  <PhoneIcon className="w-5 h-5" />
                </motion.button>
                <motion.button
                  onClick={handleStartVideoCall}
                  className="p-2 rounded-full bg-purple-500/10 text-purple-600 hover:bg-purple-500/20 transition-colors"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  title="Appel vidéo"
                >
                  <VideoCameraIcon className="w-5 h-5" />
                </motion.button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Zone des messages - ajout de style pour fixer la hauteur pendant la saisie */}
      <div
        ref={messagesContainerRef}
        className="messages-container overflow-y-auto"
        style={{
          paddingTop: 'max(10px, env(safe-area-inset-top) )',
          paddingBottom: 'max(10px, env(safe-area-inset-bottom) )',
          // Fixer la hauteur pendant la saisie pour éviter les sauts
          height: isUserTyping && scrollHeightBeforeTyping.current ?
            `${scrollHeightBeforeTyping.current}px` : 'auto'
        }}
        onScroll={async (e) => {
          const el = e.currentTarget;
          if (el.scrollTop === 0 && conversationMessages.length >= 15 && !isLoadingMore) {
            setIsLoadingMore(true);
            // Sauvegarder la hauteur avant chargement
            const prevScrollHeight = el.scrollHeight;
            await useChatStore.getState().loadMoreMessages(conversationId);
            // Attendre le prochain tick pour que le DOM soit mis à jour
            setTimeout(() => {
              if (messagesContainerRef.current) {
                // Garder la position de scroll relative après ajout
                const newScrollHeight = messagesContainerRef.current.scrollHeight;
                messagesContainerRef.current.scrollTop = newScrollHeight - prevScrollHeight;
              }
              setIsLoadingMore(false);
            }, 50);
          }
        }}
      >
        <div className="space-y-3 px-4">
          {/* Loader de chargement infini en haut */}
          {isLoadingMore && (
            <div className="flex justify-center mb-2">
              <div className="w-6 h-6 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
            </div>
          )}
          <AnimatePresence>
            {conversationMessages.map((msg, index) => (
              <MessageBubble
                key={msg.id}
                message={msg}
                isOwn={msg.senderId === user?.id}
                showAvatar={
                  index === 0 ||
                  conversationMessages[index - 1]?.senderId !== msg.senderId
                }
                showTimestamp={
                  index === conversationMessages.length - 1 ||
                  conversationMessages[index + 1]?.senderId !== msg.senderId ||
                  (new Date(conversationMessages[index + 1]?.createdAt).getTime() -
                    new Date(msg.createdAt).getTime()) > 300000 // 5 minutes
                }
                onImageViewerChange={setIsViewingImage}
              />
            ))}
          </AnimatePresence>

          {/* Référence pour le scroll automatique */}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Zone de saisie simple - masquée quand la sidebar est visible sur mobile */}
      <AnimatePresence>
        {!isSidebarVisible && !isViewingImage && (
          <motion.div
            className="fixed bottom-0 left-0 right-0 z-40 border-t border-gray-200/30 rounded-2xl backdrop-blur-lg bg-white/30 dark:bg-gray-900/30 shadow-lg"
            style={{
              bottom: 'max(80px, env(safe-area-inset-bottom))',
              paddingLeft: 'max(8px, env(safe-area-inset-left))',
              paddingRight: 'max(8px, env(safe-area-inset-right))',
              paddingBottom: 'max(50px, env(safe-area-inset-bottom))',
              paddingTop: '8px',
              boxShadow: '0 4px 16px 0 rgba(31, 38, 135, 0.07)',
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
              border: '1px solid rgba(255, 255, 255, 0.18)',
              margin: '0 6px'
            }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.2 }}
          >
            <div className="flex items-end space-x-3">
              {/* Boutons d'attachement */}
              <div className="flex space-x-1">
                <button
                  className="p-2 bg-blue-50/70 text-blue-500 hover:text-blue-600 hover:bg-blue-100/80 rounded-full transition-colors shadow-sm"
                  onClick={() => setShowImageSelector(true)}
                  title="Envoyer une image"
                >
                  <PhotoIcon className="w-6 h-6" />
                </button>

                <button
                  className="p-2 bg-purple-50/70 text-purple-500 hover:text-purple-600 hover:bg-purple-100/80 rounded-full transition-colors shadow-sm"
                  onClick={() => setShowVoiceRecorder(true)}
                  title="Enregistrer un message vocal"
                >
                  <MicrophoneIcon className="w-6 h-6" />
                </button>
              </div>

              {/* Champ de saisie */}
              <div className="flex-1 relative">
                <input
                  ref={inputRef}
                  type="text"
                  value={message}
                  onChange={(e) => handleInputChange(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Tapez votre message..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none
                    bg-gray-800 text-white placeholder-gray-400 transition-colors
                    dark:bg-gray-800 dark:text-white dark:placeholder-gray-400 text-[1rem]"
                  autoFocus
                />
              </div>

              {/* Bouton d'envoi */}
              <motion.button
                onClick={handleSendMessage}
                disabled={!message.trim()}
                className={`p-2 rounded-full transition-all ${message.trim()
                  ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-md'
                  : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  }`}
                whileHover={message.trim() ? { scale: 1.05 } : {}}
                whileTap={message.trim() ? { scale: 0.95 } : {}}
              >
                <PaperAirplaneIcon className="w-6 h-6" />
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sélecteur d'images */}
      <ImageSelector
        isVisible={showImageSelector && !isSidebarVisible && !isViewingImage}
        onImageSend={handleSendImage}
        onCancel={() => setShowImageSelector(false)}
      />

      {/* Enregistreur vocal */}
      <VoiceRecorder
        isVisible={showVoiceRecorder}
        onSend={handleSendVoice}
        onCancel={() => setShowVoiceRecorder(false)}
      />
    </div>
  )
}