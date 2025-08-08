'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { WifiIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline'

interface ConnectionStatusProps {
  isConnected: boolean
}

export function ConnectionStatus({ isConnected }: ConnectionStatusProps) {
  const [showStatus, setShowStatus] = useState(true)

  // Masquer automatiquement l'indicateur après 5 secondes si connecté
  useEffect(() => {
    if (isConnected) {
      const timer = setTimeout(() => {
        setShowStatus(false)
      }, 5000)

      return () => clearTimeout(timer)
    } else {
      setShowStatus(true)
    }
  }, [isConnected])

  // Afficher à nouveau lors d'un changement d'état
  useEffect(() => {
    setShowStatus(true)
  }, [isConnected])

  return (
    <AnimatePresence>
      {(showStatus || !isConnected) && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          exit={{ scale: 0 }}
          className={`flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-medium cursor-pointer ${isConnected
              ? 'bg-green-100 text-green-700'
              : 'bg-red-100 text-red-700 animate-pulse'
            }`}
          onClick={() => setShowStatus(!showStatus)}
        >
          {isConnected ? (
            <>
              <WifiIcon className="w-3 h-3" />
              <span>En ligne</span>
            </>
          ) : (
            <>
              <ExclamationTriangleIcon className="w-3 h-3" />
              <span>Hors ligne</span>
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )
}