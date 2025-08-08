import { useEffect } from 'react'
import { useChatStore } from '@/stores/chat'
import { useAuthStore } from '@/stores/auth'

/**
 * Hook pour maintenir les statuts des utilisateurs à jour
 * Vérifie périodiquement le statut de tous les utilisateurs visibles
 */
export function useUserStatusUpdater() {
    const { updateAllUsersStatus } = useChatStore()
    const { isAuthenticated } = useAuthStore()

    useEffect(() => {
        if (!isAuthenticated) return

        // Vérifier immédiatement les statuts
        updateAllUsersStatus()

        // Puis vérifier toutes les 60 secondes
        const interval = setInterval(() => {
            updateAllUsersStatus()
        }, 60000) // 1 minute

        return () => clearInterval(interval)
    }, [isAuthenticated, updateAllUsersStatus])
}
