'use client'

import { useRef } from 'react'
import { motion } from 'framer-motion'
import { PaperAirplaneIcon, PhotoIcon, MicrophoneIcon } from '@heroicons/react/24/outline'

interface MessageInputProps {
  message: string
  onMessageChange: (value: string) => void
  onSendMessage: () => void
  onShowImageSelector: () => void
  onShowVoiceRecorder: () => void
}

export function MessageInput({
  message,
  onMessageChange,
  onSendMessage,
  onShowImageSelector,
  onShowVoiceRecorder,
}: MessageInputProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      onSendMessage()
    }
  }

  return (
    <motion.div
      className="chat-input-area"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="flex items-center space-x-2">
        <button
          className="p-2 rounded-full hover:bg-white/10"
          onClick={onShowImageSelector}
        >
          <PhotoIcon className="w-6 h-6 text-white" />
        </button>
        <button
          className="p-2 rounded-full hover:bg-white/10"
          onClick={onShowVoiceRecorder}
        >
          <MicrophoneIcon className="w-6 h-6 text-white" />
        </button>
        <div className="flex-1">
          <input
            ref={inputRef}
            type="text"
            value={message}
            onChange={(e) => onMessageChange(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Écrire un message..."
            className="chat-input placeholder-gray-400"
            autoFocus
          />
        </div>
        <motion.button
          onClick={onSendMessage}
          disabled={!message.trim()}
          className="p-3 rounded-full bg-blue-600 text-white disabled:bg-gray-500"
          whileHover={message.trim() ? { scale: 1.05 } : {}}
          whileTap={message.trim() ? { scale: 0.95 } : {}}
        >
          <PaperAirplaneIcon className="w-6 h-6" />
        </motion.button>
      </div>
    </motion.div>
  )
}
