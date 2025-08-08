'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import type { Message } from '@/types'
import { CheckIcon } from '@heroicons/react/24/outline'
import { ImageViewer } from './ImageViewer'
import { VoiceMessage } from './VoiceMessage'

interface MessageBubbleProps {
  message: Message
  isOwn: boolean
  showAvatar: boolean
  showTimestamp: boolean
  onImageViewerChange?: (isOpen: boolean) => void
}

export function MessageBubble({
  message,
  isOwn,
  showAvatar,
  showTimestamp,
  onImageViewerChange,
}: MessageBubbleProps) {
  const [isImageViewerOpen, setIsImageViewerOpen] = useState(false)

  const toggleImageViewer = (isOpen: boolean) => {
    setIsImageViewerOpen(isOpen)
    onImageViewerChange?.(isOpen)
  }

  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const getStatusIcon = () => {
    const iconClass = "w-4 h-4"
    switch (message.status) {
      case 'SENT': return <CheckIcon className={`${iconClass} text-gray-400`} />
      case 'DELIVERED': return <><CheckIcon className={`${iconClass} text-gray-400`} /><CheckIcon className={`${iconClass} text-gray-400 -ml-2`} /></>
      case 'READ': return <><CheckIcon className={`${iconClass} text-blue-400`} /><CheckIcon className={`${iconClass} text-blue-400 -ml-2`} /></>
      default: return null
    }
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  }

  const bubbleClass = `message-bubble ${isOwn ? 'message-sent' : 'message-received'}`

  const renderContent = () => {
    switch (message.type) {
      case 'IMAGE':
        return (
          <div
            className="relative cursor-pointer group overflow-hidden rounded-lg"
            onClick={() => toggleImageViewer(true)}
          >
            <img
              src={message.content}
              alt={message.metadata?.fileName || 'Image'}
              className="max-w-xs max-h-64 rounded-lg object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <span className="text-white text-sm">Agrandir</span>
            </div>
          </div>
        )
      case 'AUDIO':
        return <VoiceMessage audioUrl={message.content} duration={message.metadata?.duration} isOwn={isOwn} />
      default:
        return <p className="whitespace-pre-wrap break-words">{message.content}</p>
    }
  }

  return (
    <>
      <motion.div
        variants={itemVariants}
        className={`flex items-end gap-2 ${isOwn ? 'flex-row-reverse' : ''}`}
      >
        {showAvatar && !isOwn ? (
          <div className="avatar">
            {message.sender?.avatar ? (
              <img src={message.sender.avatar} alt="Avatar" className="w-full h-full object-cover rounded-full" />
            ) : (
              message.sender?.username[0]?.toUpperCase() || '?'
            )}
          </div>
        ) : <div className="w-10" />}

        <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}>
          <div className={bubbleClass}>
            {renderContent()}
          </div>
          {showTimestamp && (
            <div className={`flex items-center gap-1 mt-1 px-2 ${isOwn ? 'flex-row-reverse' : ''}`}>
              <span className="text-xs text-gray-400">{formatTime(message.createdAt)}</span>
              {isOwn && getStatusIcon()}
            </div>
          )}
        </div>
      </motion.div>

      {message.type === 'IMAGE' && (
        <ImageViewer
          imageUrl={message.content}
          isOpen={isImageViewerOpen}
          onClose={() => toggleImageViewer(false)}
          fileName={message.metadata?.fileName}
        />
      )}
    </>
  )
}