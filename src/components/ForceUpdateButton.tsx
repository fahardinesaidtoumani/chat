'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowPathIcon } from '@heroicons/react/24/outline'

interface ForceUpdateButtonProps {
    className?: string
}

export function ForceUpdateButton({ className = '' }: ForceUpdateButtonProps) {
    const [isUpdating, setIsUpdating] = useState(false)

    const handleForceUpdate = async () => {
        setIsUpdating(true)

        console.log('🔄 Mise à jour forcée déclenchée par l\'utilisateur')

        try {
            // Méthode simple de rechargement dur
            console.log('🔄 Rechargement forcé...')

            // Nettoyer localStorage et sessionStorage
            if (typeof window !== 'undefined') {
                localStorage.clear()
                sessionStorage.clear()

                // Recharger avec timestamp pour éviter le cache
                const timestamp = Date.now()
                const url = new URL(window.location.href)
                url.searchParams.set('_force_refresh', timestamp.toString())
                window.location.href = url.toString()
            }
        } catch (error) {
            console.error('❌ Erreur lors de la mise à jour forcée:', error)
            if (typeof window !== 'undefined') {
                window.location.reload()
            }
        }
    }

    return (
        <motion.button
            onClick={handleForceUpdate}
            disabled={isUpdating}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className={`
                flex items-center space-x-2 px-3 py-2 
                bg-orange-600 hover:bg-orange-700 disabled:bg-gray-600 
                rounded-lg text-white text-sm transition-colors
                ${className}
            `}
        >
            <ArrowPathIcon className={`w-4 h-4 ${isUpdating ? 'animate-spin' : ''}`} />
            <span>{isUpdating ? 'Mise à jour...' : 'Recharger'}</span>
        </motion.button>
    )
}