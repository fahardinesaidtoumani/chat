import { useState } from 'react'

interface UploadState {
    isUploading: boolean
    progress: number
    error: string | null
}

interface UploadResult {
    url: string
    fileName: string
    fileSize: number
    mimeType: string
}

export function useMediaUpload() {
    const [uploadState, setUploadState] = useState<UploadState>({
        isUploading: false,
        progress: 0,
        error: null
    })

    // Accepte image ou vidéo
    const uploadMedia = async (file: File): Promise<UploadResult | null> => {
        setUploadState({
            isUploading: true,
            progress: 0,
            error: null
        })

        try {
            const formData = new FormData()
            // Pour compatibilité backend, clé 'image' pour image, 'media' pour vidéo
            let endpoint = ''
            if (file.type.startsWith('image/')) {
                formData.append('image', file)
                endpoint = '/api/upload/image'
            } else if (file.type.startsWith('video/')) {
                formData.append('media', file)
                endpoint = '/api/upload/video'
            } else {
                throw new Error('Type de fichier non supporté')
            }

            const response = await fetch(endpoint, {
                method: 'POST',
                body: formData
            })

            if (!response.ok) {
                const errorData = await response.json()
                throw new Error(errorData.error || 'Erreur lors de l\'upload')
            }

            const result = await response.json()

            setUploadState({
                isUploading: false,
                progress: 100,
                error: null
            })

            return {
                url: result.url,
                fileName: result.fileName,
                fileSize: result.fileSize,
                mimeType: result.mimeType
            }

        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Erreur inconnue'

            setUploadState({
                isUploading: false,
                progress: 0,
                error: errorMessage
            })

            return null
        }
    }

    const resetUploadState = () => {
        setUploadState({
            isUploading: false,
            progress: 0,
            error: null
        })
    }

    return {
        uploadState,
        uploadMedia,
        resetUploadState
    }
}
