'use client'

import { useUserStatusUpdater } from '@/hooks/useUserStatus'

/**
 * Composant qui gère la mise à jour automatique des statuts utilisateurs
 * Ne rend rien visuellement, mais maintient les statuts à jour en arrière-plan
 */
export function UserStatusManager() {
    useUserStatusUpdater()
    return null
}
