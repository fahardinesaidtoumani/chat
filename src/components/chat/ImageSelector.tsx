'use client'

import { useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { PhotoIcon, XMarkIcon, PaperAirplaneIcon } from '@heroicons/react/24/outline'
import { useMediaUpload } from '@/hooks/useImageUpload'

interface ImageSelectorProps {
    onImageSend: (
        url: string,
        metadata: { fileName: string; fileSize: number; mimeType: string },
        type: 'IMAGE' | 'VIDEO'
    ) => void
    onCancel: () => void
    isVisible: boolean
}

export function ImageSelector({ onImageSend, onCancel, isVisible }: ImageSelectorProps) {
    const [selectedImage, setSelectedImage] = useState<File | null>(null)
    const [previewUrl, setPreviewUrl] = useState<string | null>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const { uploadState, uploadMedia, resetUploadState } = useMediaUpload()

    const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0]
        if (!file) return

        // Vérifier que c'est une image ou une vidéo
        const isImage = file.type.startsWith('image/')
        const isVideo = file.type.startsWith('video/')
        if (!isImage && !isVideo) {
            alert('Veuillez sélectionner un fichier image ou vidéo')
            return
        }

        // Vérifier la taille (max 10MB pour image, 30MB pour vidéo)
        const maxSize = isImage ? 10 * 1024 * 1024 : 100 * 1024 * 1024
        if (file.size > maxSize) {
            alert(isImage
                ? "L'image est trop volumineuse (max 10MB)"
                : "La vidéo est trop volumineuse (max 30MB)"
            )
            return
        }

        setSelectedImage(file)

        // Créer une URL de prévisualisation
        const url = URL.createObjectURL(file)
        setPreviewUrl(url)

        // Nettoyer l'état d'upload précédent
        resetUploadState()
    }

    const handleSendImage = async () => {
        if (!selectedImage) return

        const result = await uploadMedia(selectedImage)

        if (result) {
            const kind: 'IMAGE' | 'VIDEO' = selectedImage.type.startsWith('video/') ? 'VIDEO' : 'IMAGE'
            onImageSend(
                result.url,
                {
                    fileName: result.fileName,
                    fileSize: result.fileSize,
                    mimeType: result.mimeType,
                },
                kind
            )
            handleCancel()
        }
    }

    const handleCancel = () => {
        if (previewUrl) {
            URL.revokeObjectURL(previewUrl)
        }
        setSelectedImage(null)
        setPreviewUrl(null)
        resetUploadState()
        onCancel()
    }

    const formatFileSize = (bytes: number) => {
        if (bytes === 0) return '0 Bytes'
        const k = 1024
        const sizes = ['Bytes', 'KB', 'MB', 'GB']
        const i = Math.floor(Math.log(bytes) / Math.log(k))
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
    }

    return (
        <AnimatePresence>
            {isVisible && (
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 20 }}
                    className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 shadow-lg"
                    style={{
                        bottom: 'max(90px, env(safe-area-inset-bottom) + 30px)',
                        paddingLeft: 'max(16px, env(safe-area-inset-left))',
                        paddingRight: 'max(16px, env(safe-area-inset-right))',
                        paddingBottom: 'max(20px, env(safe-area-inset-bottom))',
                        paddingTop: '20px'
                    }}
                >
                    <div className="space-y-4">
                        {/* En-tête */}
                        <div className="flex justify-between items-center">
                            <h3 className="font-medium text-gray-900">Envoyer une image</h3>
                            <button
                                onClick={handleCancel}
                                className="p-1 hover:bg-gray-100 rounded-full transition-colors"
                            >
                                <XMarkIcon className="w-5 h-5 text-gray-500" />
                            </button>
                        </div>

                        {!selectedImage ? (
                            /* Sélection d'image */
                            <div className="space-y-3">
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/*,video/*"
                                    onChange={handleFileSelect}
                                    className="hidden"
                                />

                                <button
                                    onClick={() => fileInputRef.current?.click()}
                                    className="w-full flex items-center justify-center space-x-2 p-4 border-2 border-dashed border-gray-300 hover:border-blue-400 rounded-lg transition-colors"
                                >
                                    <PhotoIcon className="w-6 h-6 text-gray-400" />
                                    <span className="text-gray-600">Sélectionner une image ou une vidéo</span>
                                </button>

                                <p className="text-xs text-gray-500 text-center">
                                    Formats supportés: JPG, PNG, GIF, WebP (max 10MB), MP4, WebM, MOV (max 30MB)
                                </p>
                            </div>
                        ) : (
                            /* Prévisualisation et envoi */
                            <div className="space-y-3">
                                {/* Prévisualisation */}
                                <div className="relative">
                                    {selectedImage.type.startsWith('image/') ? (
                                        <img
                                            src={previewUrl!}
                                            alt="Aperçu"
                                            className="max-w-full max-h-32 object-cover rounded-lg border"
                                        />
                                    ) : (
                                        <video
                                            src={previewUrl!}
                                            controls
                                            className="max-w-full max-h-32 object-cover rounded-lg border"
                                        />
                                    )}
                                    <button
                                        onClick={() => {
                                            if (previewUrl) URL.revokeObjectURL(previewUrl)
                                            setSelectedImage(null)
                                            setPreviewUrl(null)
                                        }}
                                        className="absolute top-2 right-2 p-1 bg-red-500 hover:bg-red-600 text-white rounded-full transition-colors"
                                    >
                                        <XMarkIcon className="w-4 h-4" />
                                    </button>
                                </div>

                                {/* Informations du fichier */}
                                <div className="text-sm text-gray-600">
                                    <p className="truncate">{selectedImage.name}</p>
                                    <p>{formatFileSize(selectedImage.size)}</p>
                                </div>

                                {/* Barre de progression */}
                                {uploadState.isUploading && (
                                    <div className="w-full bg-gray-200 rounded-full h-2">
                                        <motion.div
                                            className="bg-blue-600 h-2 rounded-full"
                                            initial={{ width: 0 }}
                                            animate={{ width: `${uploadState.progress}%` }}
                                            transition={{ duration: 0.3 }}
                                        />
                                    </div>
                                )}

                                {/* Erreur */}
                                {uploadState.error && (
                                    <div className="text-red-500 text-sm">
                                        {uploadState.error}
                                    </div>
                                )}

                                {/* Actions */}
                                <div className="flex space-x-2">
                                    <button
                                        onClick={() => fileInputRef.current?.click()}
                                        className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                                    >
                                        Changer de fichier
                                    </button>
                                    <button
                                        onClick={handleSendImage}
                                        disabled={uploadState.isUploading}
                                        className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {uploadState.isUploading ? (
                                            <>
                                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                                <span>Envoi...</span>
                                            </>
                                        ) : (
                                            <>
                                                <PaperAirplaneIcon className="w-4 h-4" />
                                                <span>Envoyer</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    )
}
