'use client'

import { useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MessageBubble } from './MessageBubble'
import type { Message, User } from '@/types'

interface MessageListProps {
  messages: Message[]
  user: User | null
  onImageViewerChange: (isOpen: boolean) => void
}

export function MessageList({ messages, user, onImageViewerChange }: MessageListProps) {
  const messagesContainerRef = useRef<HTMLDivElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05,
      },
    },
  }

  return (
    <motion.div
      ref={messagesContainerRef}
      className="messages-container"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <AnimatePresence initial={false}>
        {messages.map((msg, index) => (
          <MessageBubble
            key={msg.id}
            message={msg}
            isOwn={msg.senderId === user?.id}
            showAvatar={index === 0 || messages[index - 1]?.senderId !== msg.senderId}
            showTimestamp={index === messages.length - 1 || messages[index + 1]?.senderId !== msg.senderId}
            onImageViewerChange={onImageViewerChange}
          />
        ))}
      </AnimatePresence>
      <div ref={messagesEndRef} />
    </motion.div>
  )
}
