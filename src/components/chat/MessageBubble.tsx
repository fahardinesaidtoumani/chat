'use client'

import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { Message } from '@/types'
import { CheckIcon } from '@heroicons/react/24/outline'
import { ImageViewer } from './ImageViewer'
import { VoiceMessage } from './VoiceMessage'
import { VideoViewer } from './VideoViewer'

interface MessageBubbleProps {
  message: Message
  isOwn: boolean
  showAvatar: boolean
  showTimestamp: boolean
  onImageViewerChange?: (isOpen: boolean) => void
  isLoading?: boolean
  onAnimationComplete?: () => void
  // Nouvelle propriété pour indiquer si ce message devrait déclencher un chargement
  isLoadTrigger?: boolean
  // Nouvelle propriété pour notifier quand ce message devient visible/invisible
  onVisibilityChange?: (isVisible: boolean) => void
}

export function MessageBubble({
  message,
  isOwn,
  showAvatar,
  showTimestamp,
  onImageViewerChange,
  isLoading = false,
  onAnimationComplete,
  isLoadTrigger = false,
  onVisibilityChange
}: MessageBubbleProps) {
  const [isImageViewerOpen, setIsImageViewerOpen] = useState(false)
  const [isVideoViewerOpen, setIsVideoViewerOpen] = useState(false)
  const messageRef = useRef<HTMLDivElement>(null)
  const [isVisible, setIsVisible] = useState(false)
  const observerRef = useRef<IntersectionObserver | null>(null)

  useEffect(() => {
    // Marquer le message comme visible après un court délai pour animer son apparition
    const timer = setTimeout(() => {
      setIsVisible(true)
    }, 50)

    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    // Configurer l'Intersection Observer seulement si ce message est un déclencheur de chargement
    if (isLoadTrigger && messageRef.current && onVisibilityChange) {
      observerRef.current = new IntersectionObserver(
        (entries) => {
          // Notifier quand le message entre ou sort de la vue
          const isIntersecting = entries[0].isIntersecting;
          onVisibilityChange(isIntersecting);
        },
        {
          // Déclencher quand le message est à mi-chemin dans la vue
          threshold: 0.7,
          // Possibilité d'ajouter une marge pour déclencher plus tôt
          rootMargin: '400px 0px'
        }
      );

      // Observer ce message spécifique
      observerRef.current.observe(messageRef.current);
    }

    return () => {
      // Nettoyer l'observer quand le composant est démonté
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [isLoadTrigger, onVisibilityChange]);

  const toggleImageViewer = (isOpen: boolean) => {
    setIsImageViewerOpen(isOpen)
    if (onImageViewerChange) {
      onImageViewerChange(isOpen)
    }
  }
  const toggleVideoViewer = (isOpen: boolean) => {
    setIsVideoViewerOpen(isOpen)
  }

  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getStatusIcon = () => {
    switch (message.status) {
      case 'SENT':
        return <CheckIcon className="w-4 h-4 text-gray-400" />
      case 'DELIVERED':
        return (
          <div className="flex">
            <CheckIcon className="w-4 h-4 text-gray-400" />
            <CheckIcon className="w-4 h-4 text-gray-400 -ml-2" />
          </div>
        )
      case 'READ':
        return (
          <div className="flex">
            <CheckIcon className="w-4 h-4 text-blue-500" />
            <CheckIcon className="w-4 h-4 text-blue-500 -ml-2" />
          </div>
        )
      case 'FAILED':
        return <div className="w-4 h-4 rounded-full bg-red-500"></div>
      default:
        return null
    }
  }

  const messageVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        type: "spring" as const, // <-- Ajout de 'as const'
        stiffness: 300,
        damping: 30,
        duration: 0.4
      }
    },
    exit: { opacity: 0, scale: 0.95, transition: { duration: 0.2 } }
  }

  return (
    <AnimatePresence>
      <motion.div
        ref={messageRef}
        initial="hidden"
        animate={isVisible ? "visible" : "hidden"}
        exit="exit"
        variants={messageVariants}
        className={`flex items-end space-x-2 ${isOwn ? 'flex-row-reverse space-x-reverse' : ''}`}
        onAnimationComplete={() => {
          if (onAnimationComplete && isVisible) onAnimationComplete()
        }}
      >
        {/* Avatar (pour les messages des autres) */}
        {!isOwn && showAvatar && (
          message.sender?.avatar ? (
            <img
              src={message.sender.avatar}
              alt="Avatar"
              className="w-10 h-10 rounded-full object-cover border-2 border-white/20 shadow-lg"
            />
          ) : (
            <div className="w-10 h-10 rounded-full flex items-center justify-center bg-gradient-to-br from-blue-400 to-purple-500 text-white font-medium shadow-md">
              {message.sender?.username?.[0]?.toUpperCase() || 'U'}
            </div>
          )
        )}
        {!isOwn && !showAvatar && <div className="w-10"></div>}

        {/* Bulle de message modernisée */}
        <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}>
          {/* Nom de l'expéditeur (pour les messages des autres) */}
          {!isOwn && showAvatar && (
            <span className="text-xs text-gray-700 mb-1 px-2">
              {message.sender?.displayName || message.sender?.username || 'Utilisateur'}
            </span>
          )}

          {/* Contenu du message modernisé */}
          <div
            className={`relative group message-bubble transition-all duration-200 ${isOwn ? 'bg-blue-500 text-white' : 'bg-white/10 text-gray-100 backdrop-blur-md border border-white/10'} 
              ${isLoading ? 'animate-pulse bg-opacity-70' : ''} shadow-xl hover:scale-[1.025] hover:shadow-2xl`}
            style={{
              borderRadius: isOwn ? '1.2rem 1.2rem 0.4rem 1.2rem' : '1.2rem 1.2rem 1.2rem 0.4rem',
              minWidth: '40px',
              maxWidth: '90vw',
              padding: '0.55rem 1.1rem',
              marginBottom: '2px',
              fontSize: '1.01rem',
              lineHeight: '1.45',
              position: 'relative',
              overflow: 'visible',
              boxShadow: isOwn
                ? '0 2px 12px 2px rgba(59,130,246,0.10), 0 1.5px 8px 0 rgba(0,0,0,0.10)'
                : '0 2px 12px 2px rgba(31,41,55,0.13), 0 1.5px 8px 0 rgba(0,0,0,0.10)',
              transition: 'box-shadow 0.2s, transform 0.2s',
            }}
          >
            {/* Flèche de bulle moderne */}
            <span
              className={`absolute ${isOwn ? 'right-[-10px] bottom-2' : 'left-[-10px] bottom-2'} w-4 h-4`}
              style={{ pointerEvents: 'none' }}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d={isOwn
                  ? 'M16 16L0 16C8 16 16 8 16 16Z'
                  : 'M0 16L16 16C8 16 0 8 0 16Z'}
                  fill={isOwn ? '#3B82F6' : 'rgba(255,255,255,0.10)'} />
              </svg>
            </span>
            {/* Message de réponse (si applicable) */}
            {message.replyTo && (
              <div className="border-l-2 border-blue-200/60 pl-3 mb-2 text-sm opacity-80 bg-white/10 rounded-md py-1">
                <p className="text-xs font-semibold text-blue-700/80">
                  {message.replyTo.sender?.displayName || message.replyTo.sender?.username || 'Utilisateur'}
                </p>
                <p className="truncate text-gray-700/80">{message.replyTo.content}</p>
              </div>
            )}

            {/* Contenu principal modernisé */}
            {message.type === 'IMAGE' ? (
              <div className="space-y-2">
                {/* Image avec aperçu */}
                <div
                  className="relative cursor-pointer group overflow-hidden rounded-lg shadow-md"
                  onClick={() => toggleImageViewer(true)}
                >
                  <img
                    src={message.content}
                    alt={message.metadata?.fileName || 'Image'}
                    className="max-w-xs max-h-64 rounded-lg object-cover transition-transform duration-300 group-hover:scale-105"
                    style={{ maxWidth: '250px' }}
                  />
                  {/* Overlay au survol */}
                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all flex items-center justify-center">
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity transform scale-90 group-hover:scale-100 text-white bg-black bg-opacity-60 px-3 py-2 rounded-full flex items-center space-x-2">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                      <span>Agrandir</span>
                    </div>
                  </div>
                </div>

                {/* Nom du fichier si disponible */}
                {message.metadata?.fileName && (
                  <div className="text-xs text-gray-700 flex items-center space-x-1">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <span>{message.metadata.fileName}</span>
                  </div>
                )}
              </div>
            ) : message.type === 'VIDEO' ? (
              <div className="space-y-2">
                {/* Miniature vidéo avec bouton play */}
                <div
                  className="relative cursor-pointer group overflow-hidden rounded-lg shadow-md bg-black/70 flex items-center justify-center"
                  style={{ width: '220px', height: '140px', minHeight: '80px' }}
                  onClick={() => toggleVideoViewer(true)}
                >
                  <video
                    src={`/api/stream/video?file=${encodeURIComponent((message.mediaUrl || message.content).split('/').pop() || '')}`}
                    className="w-full h-full object-cover rounded-lg pointer-events-none"
                    style={{ filter: 'brightness(0.7)' }}
                    preload="metadata"
                    muted
                    poster={"/icons/chat-icon.svg"}
                    onError={e => {
                      e.currentTarget.style.display = 'none';
                      const fallback = e.currentTarget.nextElementSibling as HTMLElement | null;
                      if (fallback && fallback.style) fallback.style.display = 'flex';
                    }}
                  />
                  {/* Overlay play */}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="bg-black bg-opacity-50 rounded-full p-3">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-white opacity-90" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-5.197-3.027A1 1 0 008 9.027v5.946a1 1 0 001.555.832l5.197-3.027a1 1 0 000-1.664z" />
                      </svg>
                    </div>
                  </div>
                  {/* Fallback si la vidéo ne se charge pas */}
                  <div style={{ display: 'none' }} className="absolute inset-0 flex flex-col items-center justify-center bg-gray-800/80 text-white">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 mb-2 text-white/70" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 21m5.25-4l.75 4m-7.5-8.5A7.5 7.5 0 1119 12.5 7.5 7.5 0 016.75 12.5zm0 0V9.75m0 2.75h2.75" />
                    </svg>
                    <span className="text-xs">Aperçu vidéo non disponible</span>
                  </div>
                </div>
                {/* Nom du fichier si disponible */}
                {message.metadata?.fileName && (
                  <div className="text-xs text-gray-700 flex items-center space-x-1">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <span>{message.metadata.fileName}</span>
                  </div>
                )}
              </div>
            ) : message.type === 'AUDIO' ? (
              <div className="audio-message-container w-full">
                <VoiceMessage
                  audioUrl={message.content}
                  duration={message.metadata?.duration}
                  isOwn={isOwn}
                />
                {message.metadata?.fileName && (
                  <div className="text-xs text-gray-700 mt-1 flex items-center space-x-1">


                  </div>
                )}
              </div>
            ) : (
              <p className={`whitespace-pre-wrap break-words ${isOwn ? 'text-white' : 'text-gray-100'} drop-shadow-[0_1px_2px_rgba(255,255,255,0.10)] text-base leading-relaxed selection:bg-blue-200/60 selection:text-blue-900`}
                style={{ wordBreak: 'break-word', letterSpacing: '0.01em', fontWeight: 400, padding: '0.1rem 0' }}>
                {message.content}
              </p>
            )}

            {/* Indicateur de chargement pour les anciens messages */}
            {isLoading && (
              <div className="flex items-center justify-center py-1">
                <div className="loader-dots flex space-x-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-blue-400/80 animate-bounce shadow-lg" style={{ animationDelay: '0ms' }}></div>
                  <div className="w-1.5 h-1.5 rounded-full bg-blue-300/80 animate-bounce shadow-lg" style={{ animationDelay: '150ms' }}></div>
                  <div className="w-1.5 h-1.5 rounded-full bg-blue-200/80 animate-bounce shadow-lg" style={{ animationDelay: '300ms' }}></div>
                </div>
              </div>
            )}
          </div>

          {/* Timestamp et statut modernisés */}
          {showTimestamp && (
            <div className={`flex items-center gap-1 mt-1 px-2 ${isOwn ? 'flex-row-reverse space-x-reverse' : ''}`}
              style={{ opacity: 0.85, fontSize: '0.80rem', color: isOwn ? '#dbeafe' : '#e0e7ef' }}>
              <span className="text-xs">
                {formatTime(message.createdAt)}
              </span>
              {isOwn && getStatusIcon()}
            </div>
          )}
        </div>

        {/* Spacer pour les messages propres */}
        {isOwn && <div className="w-10"></div>}

        {/* Visionneuse d'images */}
        {message.type === 'IMAGE' && (
          <ImageViewer
            imageUrl={message.content}
            isOpen={isImageViewerOpen}
            onClose={() => toggleImageViewer(false)}
            fileName={message.metadata?.fileName}
          />
        )}
        {/* Visionneuse de vidéos */}
        {message.type === 'VIDEO' && (
          <VideoViewer
            videoUrl={`/api/stream/video?file=${encodeURIComponent((message.mediaUrl || message.content).split('/').pop() || '')}`}
            isOpen={isVideoViewerOpen}
            onClose={() => toggleVideoViewer(false)}
            fileName={message.metadata?.fileName}
          />
        )}
      </motion.div>
    </AnimatePresence>
  )
}