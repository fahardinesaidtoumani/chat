'use client'

import { motion } from 'framer-motion'
import { Bars3Icon, PhoneIcon, VideoCameraIcon } from '@heroicons/react/24/outline'
import { TypingIndicator } from './TypingIndicator'
import type { Conversation, User } from '@/types'

interface ChatHeaderProps {
  conversation: Conversation | undefined
  otherParticipant: User | null
  isCallActive: boolean
  onToggleSidebar: () => void
  onStartCall: (type: 'voice' | 'video') => void
}

export function ChatHeader({
  conversation,
  otherParticipant,
  isCallActive,
  onToggleSidebar,
  onStartCall,
}: ChatHeaderProps) {
  return (
    <motion.header
      className="chat-header"
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="flex items-center space-x-3">
        <button
          onClick={onToggleSidebar}
          className="p-2 rounded-full hover:bg-white/10 md:hidden"
          aria-label="Toggle sidebar"
        >
          <Bars3Icon className="w-6 h-6 text-white" />
        </button>
        <div className="avatar">
          {otherParticipant?.avatar ? (
            <img src={otherParticipant.avatar} alt="Avatar" className="w-full h-full rounded-full object-cover" />
          ) : (
            otherParticipant?.username[0]?.toUpperCase() || '?'
          )}
        </div>
        <div>
          <h2 className="font-semibold text-white">
            {otherParticipant?.displayName || otherParticipant?.username || conversation?.name || 'Conversation'}
          </h2>
          <TypingIndicator conversationId={conversation?.id || ''} />
        </div>
      </div>
      <div className="flex items-center space-x-2">
        <motion.button
          onClick={() => onStartCall('voice')}
          disabled={!otherParticipant || isCallActive}
          className="p-2 rounded-full hover:bg-white/10 disabled:opacity-50"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
        >
          <PhoneIcon className="w-5 h-5 text-white" />
        </motion.button>
        <motion.button
          onClick={() => onStartCall('video')}
          disabled={!otherParticipant || isCallActive}
          className="p-2 rounded-full hover:bg-white/10 disabled:opacity-50"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
        >
          <VideoCameraIcon className="w-5 h-5 text-white" />
        </motion.button>
      </div>
    </motion.header>
  )
}
