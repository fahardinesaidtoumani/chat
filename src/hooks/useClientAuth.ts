import { useState, useEffect } from 'react'
import { useAuthStore } from '@/stores/auth'

interface UseClientAuthReturn {
    isInitialized: boolean
    user: any
    isAuthenticated: boolean
    restoreAuth: () => Promise<void>
    isMounted: boolean
}

/**
 * Hook pour gérer l'authentification côté client de manière sûre
 * Évite les erreurs d'hydratation en gérant localStorage uniquement côté client
 */
export function useClientAuth(): UseClientAuthReturn {
    const { user, setUser, isAuthenticated } = useAuthStore()
    const [isInitialized, setIsInitialized] = useState(false)
    const [isMounted, setIsMounted] = useState(false)

    // Effet pour marquer que le composant est monté côté client
    useEffect(() => {
        setIsMounted(true)
    }, [])

    const restoreAuth = async () => {
        if (typeof window === 'undefined' || !isMounted) return

        const storedUserId = localStorage.getItem('userId')

        if (!user && !isAuthenticated && storedUserId) {
            console.log('🔄 Tentative de restauration auth avec userId:', storedUserId)

            try {
                const response = await fetch('/api/users/profile', {
                    method: 'GET',
                    headers: {
                        'user-id': storedUserId,
                        'Content-Type': 'application/json'
                    }
                })

                if (response.ok) {
                    const data = await response.json()
                    console.log('✅ Auth restaurée depuis l\'API:', data.user)
                    setUser(data.user)
                } else {
                    console.log('❌ Impossible de restaurer l\'auth, userId invalide')
                    localStorage.removeItem('userId')
                }
            } catch (error) {
                console.error('Erreur lors de la restauration auth:', error)
                localStorage.removeItem('userId')
            }
        }
    }

    useEffect(() => {
        if (!isMounted) return

        let mounted = true

        const initAuth = async () => {
            console.log('🔍 Auth Check - User:', !!user, 'isAuth:', isAuthenticated)

            // Attendre un peu pour laisser Zustand se restaurer
            await new Promise(resolve => setTimeout(resolve, 200))

            if (mounted) {
                await restoreAuth()
                setIsInitialized(true)
            }
        }

        initAuth()

        return () => {
            mounted = false
        }
    }, [user, isAuthenticated, setUser, isMounted])

    return {
        isInitialized,
        user,
        isAuthenticated,
        restoreAuth,
        isMounted
    }
}