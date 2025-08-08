'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { XMarkIcon, ArrowPathIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline'

export function UpdateNotification() {
    const [showNotification, setShowNotification] = useState(false)
    const [isUpdating, setIsUpdating] = useState(false)

    useEffect(() => {
        // Fonction pour afficher la notification depuis l'extérieur
        const handleUpdateRequired = () => {
            console.log('📢 Notification de mise à jour déclenchée');
            setShowNotification(true);
        }

        // Exposer la fonction globalement pour le script de détection
        if (typeof window !== 'undefined') {
            (window as any).showUpdateNotification = handleUpdateRequired;
        }

        // Vérifier si l'URL contient des paramètres indiquant qu'une mise à jour est nécessaire
        const urlParams = new URLSearchParams(window.location.search)
        if (urlParams.has('_cache_bust') || urlParams.has('_force_refresh')) {
            // Nettoyer l'URL après la mise à jour
            const cleanUrl = new URL(window.location.href)
            cleanUrl.searchParams.delete('_cache_bust')
            cleanUrl.searchParams.delete('_force_refresh')
            cleanUrl.searchParams.delete('_update')
            window.history.replaceState({}, '', cleanUrl.toString())
        }

        // Nettoyer lors du démontage
        return () => {
            if (typeof window !== 'undefined') {
                delete (window as any).showUpdateNotification;
            }
        }
    }, [])

    const handleForceUpdate = async () => {
        setIsUpdating(true)

        try {
            // Utiliser la fonction globale de mise à jour forcée
            if ((window as any).forceAppUpdate) {
                await (window as any).forceAppUpdate()
            } else {
                // Fallback
                window.location.reload()
            }
        } catch (error) {
            console.error('Erreur lors de la mise à jour:', error)
            window.location.reload()
        }
    }

    return (
        <AnimatePresence>
            {showNotification && (
                <motion.div
                    initial={{ opacity: 0, y: -100 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -100 }}
                    className="fixed top-4 right-4 z-50 bg-orange-600 text-white rounded-lg shadow-lg p-4 max-w-sm"
                >
                    <div className="flex items-start space-x-3">
                        <ExclamationTriangleIcon className="w-6 h-6 text-orange-200 flex-shrink-0 mt-0.5" />
                        <div className="flex-1">
                            <h3 className="font-semibold text-sm">Mise à jour nécessaire</h3>
                            <p className="text-xs text-orange-100 mt-1">
                                Une nouvelle version est disponible. Mettez à jour pour voir les derniers changements.
                            </p>
                            <div className="flex space-x-2 mt-3">
                                <button
                                    onClick={handleForceUpdate}
                                    disabled={isUpdating}
                                    className="flex items-center space-x-1 px-3 py-1 bg-white text-orange-600 rounded text-xs font-medium hover:bg-orange-50 disabled:opacity-50"
                                >
                                    <ArrowPathIcon className={`w-3 h-3 ${isUpdating ? 'animate-spin' : ''}`} />
                                    <span>{isUpdating ? 'Mise à jour...' : 'Mettre à jour'}</span>
                                </button>
                                <button
                                    onClick={() => setShowNotification(false)}
                                    className="px-3 py-1 text-orange-200 text-xs hover:text-white"
                                >
                                    Plus tard
                                </button>
                            </div>
                        </div>
                        <button
                            onClick={() => setShowNotification(false)}
                            className="text-orange-200 hover:text-white"
                        >
                            <XMarkIcon className="w-4 h-4" />
                        </button>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    )
}
