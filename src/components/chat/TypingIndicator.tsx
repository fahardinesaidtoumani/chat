'use client'

import { motion } from 'framer-motion'

interface TypingIndicatorProps {
  userIds: string[]
}

export function TypingIndicator({ userIds }: TypingIndicatorProps) {
  const getUserNames = () => {
    // TODO: Récupérer les vrais noms des utilisateurs
    // Pour maintenant, on simule
    const names = userIds.map(id => `Utilisateur ${id.slice(-3)}`)
    
    if (names.length === 1) {
      return `${names[0]} est en train d'écrire`
    } else if (names.length === 2) {
      return `${names[0]} et ${names[1]} sont en train d'écrire`
    } else {
      return `${names.length} personnes sont en train d'écrire`
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="flex items-end space-x-2 mb-4"
    >
      {/* Avatar générique */}
      <div className="avatar">
        <span>...</span>
      </div>

      {/* Bulle d'indicateur */}
      
        

          <div className="typing-indicator">
            <div className="typing-dot"></div>
            <div className="typing-dot"></div>
            <div className="typing-dot"></div>
          </div>
        

    </motion.div>
  )
}