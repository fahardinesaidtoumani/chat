'use client'

import { useEffect } from 'react'
import { useAuthStore } from '@/stores/auth'
import { AuthPage } from '@/components/auth/AuthPage'
import { ChatLayout } from '@/components/layout/ChatLayout'
import { ClientOnly } from '@/components/ui/ClientOnly'

export default function HomePage() {
  const { isAuthenticated, isLoading, user } = useAuthStore()

  // Vérifier l'authentification au chargement
  useEffect(() => {
    // TODO: Vérifier si l'utilisateur a une session valide
    // Pour maintenant, on se base sur le localStorage via Zustand persist
  }, [])

  // Écran de chargement
  if (isLoading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <ClientOnly
      fallback={
        <div className="min-h-screen bg-white flex items-center justify-center">
          <div className="text-center space-y-4">
            <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="text-gray-600">Loading Chat FhrCreate...</p>
          </div>
        </div>
      }
    >
      {!isAuthenticated || !user ? <AuthPage /> : <ChatLayout />}
    </ClientOnly>
  )
}