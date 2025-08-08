'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { XMarkIcon, ArrowDownTrayIcon } from '@heroicons/react/24/outline'

interface ImageViewerProps {
    imageUrl: string
    isOpen: boolean
    onClose: () => void
    fileName?: string
}

export function ImageViewer({ imageUrl, isOpen, onClose, fileName }: ImageViewerProps) {
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        if (isOpen) {
            // Ajouter une classe pour désactiver les safe areas
            document.body.classList.add('image-viewer-active')
            document.documentElement.classList.add('image-viewer-active')
            const rootElement = document.getElementById('root')
            if (rootElement) {
                rootElement.classList.add('image-viewer-active')
            }

            // Masquer le scroll et supprimer toute bande blanche
            document.body.style.overflow = 'hidden'
            document.body.style.height = '100vh'
            document.body.style.margin = '0'
            document.body.style.padding = '0'
            document.documentElement.style.overflow = 'hidden'
            document.documentElement.style.height = '100vh'
            document.documentElement.style.margin = '0'
            document.documentElement.style.padding = '0'

            // Désactiver complètement les safe areas
            document.body.style.setProperty('padding-top', '0', 'important')
            document.body.style.setProperty('padding-bottom', '0', 'important')
            document.body.style.setProperty('padding-left', '0', 'important')
            document.body.style.setProperty('padding-right', '0', 'important')
            document.documentElement.style.setProperty('padding-top', '0', 'important')
            document.documentElement.style.setProperty('padding-bottom', '0', 'important')
            document.documentElement.style.setProperty('padding-left', '0', 'important')
            document.documentElement.style.setProperty('padding-right', '0', 'important')

            // Forcer la hauteur à ignorer les safe areas
            document.body.style.setProperty('height', '100vh', 'important')
            document.documentElement.style.setProperty('height', '100vh', 'important')
        } else {
            // Supprimer les classes
            document.body.classList.remove('image-viewer-active')
            document.documentElement.classList.remove('image-viewer-active')
            const rootElement = document.getElementById('root')
            if (rootElement) {
                rootElement.classList.remove('image-viewer-active')
            }

            // Restaurer les styles originaux
            document.body.style.overflow = 'unset'
            document.body.style.height = 'unset'
            document.body.style.margin = 'unset'
            document.body.style.padding = 'unset'
            document.documentElement.style.overflow = 'unset'
            document.documentElement.style.height = 'unset'
            document.documentElement.style.margin = 'unset'
            document.documentElement.style.padding = 'unset'

            // Restaurer les safe areas
            document.body.style.removeProperty('padding-top')
            document.body.style.removeProperty('padding-bottom')
            document.body.style.removeProperty('padding-left')
            document.body.style.removeProperty('padding-right')
            document.documentElement.style.removeProperty('padding-top')
            document.documentElement.style.removeProperty('padding-bottom')
            document.documentElement.style.removeProperty('padding-left')
            document.documentElement.style.removeProperty('padding-right')
            document.body.style.removeProperty('height')
            document.documentElement.style.removeProperty('height')
        }

        return () => {
            // Nettoyage : supprimer les classes et restaurer les styles
            document.body.classList.remove('image-viewer-active')
            document.documentElement.classList.remove('image-viewer-active')
            const rootElement = document.getElementById('root')
            if (rootElement) {
                rootElement.classList.remove('image-viewer-active')
            }

            document.body.style.overflow = 'unset'
            document.body.style.height = 'unset'
            document.body.style.margin = 'unset'
            document.body.style.padding = 'unset'
            document.documentElement.style.overflow = 'unset'
            document.documentElement.style.height = 'unset'
            document.documentElement.style.margin = 'unset'
            document.documentElement.style.padding = 'unset'

            // Restaurer les safe areas
            document.body.style.removeProperty('padding-top')
            document.body.style.removeProperty('padding-bottom')
            document.body.style.removeProperty('padding-left')
            document.body.style.removeProperty('padding-right')
            document.documentElement.style.removeProperty('padding-top')
            document.documentElement.style.removeProperty('padding-bottom')
            document.documentElement.style.removeProperty('padding-left')
            document.documentElement.style.removeProperty('padding-right')
            document.body.style.removeProperty('height')
            document.documentElement.style.removeProperty('height')
        }
    }, [isOpen])

    const handleDownload = () => {
        const link = document.createElement('a')
        link.href = imageUrl
        link.download = fileName || 'image'
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
    }

    const handleImageLoad = () => {
        setIsLoading(false)
    }

    const handleBackdropClick = (e: React.MouseEvent) => {
        if (e.target === e.currentTarget) {
            onClose()
        }
    }

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-[9999] bg-black bg-opacity-90 flex items-center justify-center"
                    onClick={handleBackdropClick}
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        width: '100vw',
                        height: '100vh',
                        zIndex: 9999,
                        margin: 0,
                        padding: 0,
                        // Ignorer les safe areas
                        paddingTop: 0,
                        paddingBottom: 0,
                        paddingLeft: 0,
                        paddingRight: 0
                    }}
                >
                    {/* Header avec boutons */}
                    <div className="absolute top-0 left-0 right-0 z-[10000] p-4 flex justify-between items-center"
                        style={{
                            paddingTop: '16px',
                            paddingLeft: '16px',
                            paddingRight: '16px'
                        }}>
                        <div className="text-white font-medium truncate max-w-xs">
                            {fileName || 'Image'}
                        </div>
                        <div className="flex space-x-2">
                            <button
                                onClick={handleDownload}
                                className="p-2 bg-black bg-opacity-50 hover:bg-opacity-70 rounded-full text-white transition-colors"
                                aria-label="Télécharger l'image"
                            >
                                <ArrowDownTrayIcon className="w-6 h-6" />
                            </button>
                            <button
                                onClick={onClose}
                                className="p-2 bg-black bg-opacity-50 hover:bg-opacity-70 rounded-full text-white transition-colors"
                                aria-label="Fermer"
                            >
                                <XMarkIcon className="w-6 h-6" />
                            </button>
                        </div>
                    </div>

                    {/* Image */}
                    <motion.div
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.8, opacity: 0 }}
                        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                        className="relative max-w-[90vw] max-h-[90vh] p-4"
                    >
                        {isLoading && (
                            <div className="absolute inset-0 flex items-center justify-center">
                                <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            </div>
                        )}

                        <img
                            src={imageUrl}
                            alt="Image en plein écran"
                            className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
                            onLoad={handleImageLoad}
                            style={{ display: isLoading ? 'none' : 'block' }}
                        />
                    </motion.div>

                    {/* Instructions */}
                    <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 text-white text-sm opacity-75"
                        style={{
                            paddingBottom: '16px'
                        }}>
                        Cliquez à l'extérieur pour fermer
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    )
}
