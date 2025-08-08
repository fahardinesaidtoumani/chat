'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { User } from '@/types'
import {
  UserIcon,
  ArrowRightOnRectangleIcon,
  Cog6ToothIcon,
  ChevronDownIcon
} from '@heroicons/react/24/outline'
import { useRouter } from 'next/navigation'

interface UserMenuProps {
  user: User
  onLogout: () => void
}

export function UserMenu({ user, onLogout }: UserMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const router = useRouter()

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  const copyShortId = () => {
    navigator.clipboard.writeText(`@${user.shortId}`)
    // TODO: Afficher une notification
    console.log('ID court copié !')
  }

  const goToProfile = () => {
    console.log('🔄 Navigation vers le profil...')
    console.log('🔍 État actuel user:', user)
    console.log('🔍 User ID:', user?.id)
    setIsOpen(false)
    console.log('🔄 Router.push vers /profile')
    router.push('/profile')
    console.log('✅ Router.push exécuté')
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center space-x-3 p-3 hover:bg-gray-50 rounded-xl transition-colors"
      >
        {user.avatar ? (
          <img
            src={user.avatar}
            alt="Avatar"
            className="w-12 h-12 rounded-full object-cover border-2 border-white/20"
          />
        ) : (
          <div className="avatar-large">
            {getInitials(user.displayName || user.username)}
          </div>
        )}

        <div className="flex-1 text-left">
          <p className="font-semibold text-gray-900">
            {user.displayName || user.username}
          </p>
          <p className="text-sm text-gray-500">
            @{user.shortId}
          </p>
        </div>

        <ChevronDownIcon
          className={`w-5 h-5 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''
            }`}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-xl shadow-lg z-30"
          >
            <div className="p-2 space-y-1">
              {/* Informations utilisateur */}
              <div className="px-3 py-2 border-b border-gray-100">
                <p className="text-sm font-medium text-gray-900">
                  {user.displayName || user.username}
                </p>
                <button
                  onClick={copyShortId}
                  className="text-xs text-blue-600 hover:text-blue-700 transition-colors"
                >
                  @{user.shortId} (cliquer pour copier)
                </button>
              </div>

              {/* Menu items */}
              <button
                onClick={() => {
                  setIsOpen(false)
                  // TODO: Ouvrir les paramètres
                  console.log('Paramètres')
                }}
                className="w-full flex items-center space-x-3 px-3 py-2 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
              >
                <Cog6ToothIcon className="w-5 h-5 text-gray-400" />
                <span>Paramètres</span>
              </button>

              <button
                onClick={goToProfile}
                className="w-full flex items-center space-x-3 px-3 py-2 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
              >
                <UserIcon className="w-5 h-5 text-gray-400" />
                <span>Profile</span>
              </button>

              <div className="border-t border-gray-100 my-1"></div>

              <button
                onClick={() => {
                  setIsOpen(false)
                  onLogout()
                }}
                className="w-full flex items-center space-x-3 px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              >
                <ArrowRightOnRectangleIcon className="w-5 h-5" />
                <span>Se déconnecter</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}