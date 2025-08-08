'use client'

import { useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  FingerPrintIcon,
  UserIcon,
  DevicePhoneMobileIcon
} from '@heroicons/react/24/outline'
import { useWebAuth } from '@/hooks/useWebAuth'

interface WebAuthButtonProps {
  mode: 'register' | 'login'
  username?: string
  onSuccess?: () => void
  onError?: (error: string) => void
}

export function WebAuthButton({ mode, username, onSuccess, onError }: WebAuthButtonProps) {
  const { isSupported, isPlatformSupported, isLoading, error, register, authenticate, checkSupport } = useWebAuth()

  useEffect(() => {
    checkSupport()
  }, [checkSupport])

  const handleAuth = async () => {
    try {
      if (mode === 'register' && username) {
        await register(username)
      } else {
        await authenticate(username)
      }
      onSuccess?.()
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Erreur inconnue'
      console.error('Erreur authentification:', errorMessage)
      onError?.(errorMessage)
    }
  }

  const getIcon = () => {
    if (isPlatformSupported) {
      return <FingerPrintIcon className="w-6 h-6" />
    }
    if (isSupported) {
      return <DevicePhoneMobileIcon className="w-6 h-6" />
    }
    return <UserIcon className="w-6 h-6" />
  }

  const getButtonText = () => {
    if (isLoading) {
      return mode === 'register' ? 'Inscription en cours...' : 'Connexion en cours...'
    }

    if (isPlatformSupported) {
      return mode === 'register'
        ? 'S\'inscrire avec Face ID / Touch ID'
        : 'Se connecter avec Face ID / Touch ID'
    }

    return mode === 'register'
      ? 'S\'inscrire avec clé de sécurité'
      : 'Se connecter avec clé de sécurité'
  }

  return (
    <div className="w-full space-y-4">
      <motion.button
        onClick={handleAuth}
        disabled={isLoading || !isSupported}
        className={`
          w-full flex items-center justify-center gap-3 px-6 py-4
          backdrop-blur-sm border rounded-2xl font-semibold
          transition-all duration-300 group relative overflow-hidden
          ${isLoading || !isSupported
            ? 'bg-gray-500/20 border-gray-400/30 text-gray-400 cursor-not-allowed'
            : 'bg-gradient-to-r from-purple-500/80 to-blue-500/80 border-purple-400/50 text-white hover:from-purple-600 hover:to-blue-600 hover:border-purple-300 hover:shadow-lg hover:shadow-purple-500/25'
          }
        `}
        whileHover={!isLoading && isSupported ? { scale: 1.02, y: -2 } : {}}
        whileTap={!isLoading && isSupported ? { scale: 0.98 } : {}}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        {/* Animated background gradient */}
        {!isLoading && isSupported && (
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-purple-600/20 to-blue-600/20"
            initial={{ x: '-100%' }}
            whileHover={{ x: '100%' }}
            transition={{ duration: 0.6 }}
          />
        )}

        {isLoading ? (
          <motion.div
            className="w-6 h-6 border-2 border-current border-t-transparent rounded-full"
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          />
        ) : (
          <motion.div
            className="w-6 h-6 relative z-10"
            whileHover={{ rotate: 10, scale: 1.1 }}
            transition={{ type: "spring", stiffness: 300 }}
          >
            {getIcon()}
          </motion.div>
        )}

        <span className="font-medium relative z-10">{getButtonText()}</span>

        {!isLoading && isSupported && (
          <motion.div
            className="w-2 h-2 bg-white/60 rounded-full opacity-0 group-hover:opacity-100 relative z-10"
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          />
        )}
      </motion.button>

      {/* Error states */}
      {!isSupported && (
        <motion.div
          className="text-center text-sm backdrop-blur-sm bg-red-500/20 border border-red-400/30 rounded-xl p-3"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5 }}
        >
          <p className="text-red-300 font-medium">WebAuthn n&apos;est pas supporté sur cet appareil</p>
          <p className="text-xs mt-1 text-red-400">
            Utilisez un navigateur moderne (Chrome, Firefox, Safari)
          </p>
        </motion.div>
      )}

      {isSupported && !isPlatformSupported && (
        <motion.div
          className="text-center text-sm backdrop-blur-sm bg-amber-500/20 border border-amber-400/30 rounded-xl p-3"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5 }}
        >
          <div className="flex items-center justify-center gap-2 mb-1">
            <div className="w-3 h-3 bg-amber-400 rounded-full animate-pulse"></div>
            <p className="text-amber-300 font-medium">Authentification sans mot de passe disponible</p>
          </div>
          <p className="text-xs text-amber-400">
            Utilisez Face ID, Touch ID ou clé de sécurité physique
          </p>
        </motion.div>
      )}

      {error && (
        <motion.div
          className="text-center text-sm backdrop-blur-sm bg-red-500/20 border border-red-400/30 rounded-xl p-3"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <p className="text-red-300 font-medium">{error}</p>
        </motion.div>
      )}
    </div>
  )
}