'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChatBubbleLeftRightIcon } from '@heroicons/react/24/outline'
import { WebAuthButton } from './WebAuthButton'
import { useAuthWithNotifications } from '@/hooks/useAuthWithNotifications'

export function AuthPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [username, setUsername] = useState('')
  const [error, setError] = useState('')
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  // Utiliser le hook pour gérer les notifications après connexion
  useAuthWithNotifications(isAuthenticated);

  const handleSuccess = () => {
    console.log('Authentification réussie !')
    setIsAuthenticated(true);
  }

  const handleError = (error: string) => {
    setError(error)
    setTimeout(() => setError(''), 5000)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Éléments de fond animés */}
      <div className="absolute inset-0">
        <motion.div
          className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/20 rounded-full mix-blend-multiply filter blur-xl"
          animate={{
            x: [0, 100, 0],
            y: [0, -100, 0],
            scale: [1, 1.2, 1],
          }}
          transition={{
            duration: 20,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        />
        <motion.div
          className="absolute top-3/4 right-1/4 w-96 h-96 bg-blue-500/20 rounded-full mix-blend-multiply filter blur-xl"
          animate={{
            x: [0, -100, 0],
            y: [0, 100, 0],
            scale: [1.2, 1, 1.2],
          }}
          transition={{
            duration: 25,
            repeat: Infinity,
            ease: "easeInOut",
            delay: 2
          }}
        />
        <motion.div
          className="absolute top-1/2 left-1/2 w-72 h-72 bg-pink-500/10 rounded-full mix-blend-multiply filter blur-xl"
          animate={{
            rotate: [0, 360],
            scale: [1, 1.3, 1],
          }}
          transition={{
            duration: 30,
            repeat: Infinity,
            ease: "linear"
          }}
        />
      </div>

      {/* Conteneur principal */}
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="relative backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl shadow-2xl p-8 w-full max-w-md"
      >
        {/* En-tête */}
        <div className="text-center mb-8">
          <motion.div
            className="mx-auto w-20 h-20 bg-gradient-to-r from-purple-400 via-blue-400 to-cyan-400 rounded-3xl flex items-center justify-center mb-6 shadow-xl"
            whileHover={{ scale: 1.05, rotate: 5 }}
            whileTap={{ scale: 0.95 }}
          >
            <ChatBubbleLeftRightIcon className="w-10 h-10 text-white" />
          </motion.div>
          <motion.h1
            className="text-4xl font-bold bg-gradient-to-r from-white via-gray-100 to-gray-300 bg-clip-text text-transparent mb-3"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            Chat FhrCreate
          </motion.h1>
          <motion.p
            className="text-gray-300 text-lg"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            Messagerie moderne et sécurisée
          </motion.p>
        </div>

        <div className="space-y-6">
          {/* Sélecteur de mode avec effet glassmorphism */}
          <motion.div
            className="flex backdrop-blur-sm bg-white/10 border border-white/20 rounded-2xl p-1"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
          >
            <motion.button
              onClick={() => setMode('login')}
              className={`flex-1 py-3 px-6 rounded-xl text-sm font-semibold transition-all duration-300 ${mode === 'login'
                ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white shadow-lg'
                : 'text-gray-300 hover:text-white hover:bg-white/10'
                }`}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              Se connecter
            </motion.button>
            {/* <motion.button
              onClick={() => setMode('register')}
              className={`flex-1 py-3 px-6 rounded-xl text-sm font-semibold transition-all duration-300 ${mode === 'register'
                ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white shadow-lg'
                : 'text-gray-300 hover:text-white hover:bg-white/10'
                }`}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              S&apos;inscrire
            </motion.button> */}
          </motion.div>

          {/* Contenu du formulaire */}
          <AnimatePresence mode="wait">
            <motion.div
              key={mode}
              initial={{ opacity: 0, x: mode === 'register' ? 20 : -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: mode === 'register' ? -20 : 20 }}
              transition={{ duration: 0.3 }}
              className="space-y-4"
            >
              {/* Champ nom d'utilisateur pour l'inscription */}
              {/* {mode === 'register' && (
                <motion.div
                  className="space-y-3"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                >
                  <label className="block text-sm font-medium text-gray-200">
                    Nom d&apos;utilisateur
                  </label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Choisissez votre nom d'utilisateur"
                    className="w-full px-4 py-4 backdrop-blur-sm bg-white/10 border border-white/20 rounded-2xl focus:ring-2 focus:ring-purple-400 focus:border-transparent transition-all text-white placeholder-gray-400"
                    required
                  />
                </motion.div>
              )} */}

              {/* Champ nom d'utilisateur pour la connexion */}
              {mode === 'login' && (
                <motion.div
                  className="space-y-3"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                >
                  <label className="block text-sm font-medium text-gray-200">
                    Nom d&apos;utilisateur ou ID court (optionnel)
                  </label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="ex: Alice ou @B9SmHdSs"
                    className="w-full px-4 py-4 backdrop-blur-sm bg-white/10 border border-white/20 rounded-2xl focus:ring-2 focus:ring-purple-400 focus:border-transparent transition-all text-white placeholder-gray-400"
                  />
                  <p className="text-xs text-gray-400">
                    Laissez vide pour une détection automatique
                  </p>
                </motion.div>
              )}

              {/* Bouton WebAuthn */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <WebAuthButton
                  mode={mode}
                  username={username}
                  onSuccess={handleSuccess}
                  onError={handleError}
                />
              </motion.div>
            </motion.div>
          </AnimatePresence>

          {/* Message d'erreur */}
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.95 }}
                className="p-4 backdrop-blur-sm bg-red-500/20 border border-red-400/30 rounded-2xl"
              >
                <p className="text-sm text-red-300">{error}</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Info WebAuthn avec style moderne */}
          <motion.div
            className="text-center pt-6 border-t border-white/20"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
          >
            <div className="space-y-4">
              <motion.div
                className="flex items-center justify-center space-x-3 text-sm text-gray-300"
                whileHover={{ scale: 1.02 }}
              >
                <div className="p-2 bg-gradient-to-r from-purple-400 to-blue-400 rounded-xl">
                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                <span className="font-medium">Authentification biométrique disponible</span>
              </motion.div>

              <div className="text-xs text-gray-400 space-y-2">
                <p className="font-medium">🔥 Authentification sans mot de passe</p>
                <p>Utilisez Face ID, Touch ID ou clé de sécurité</p>
              </div>
            </div>
          </motion.div>
        </div>
      </motion.div>
    </div>
  )
}