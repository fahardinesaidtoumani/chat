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

export function useImageUpload() {
    const [uploadState, setUploadState] = useState<UploadState>({
        isUploading: false,
        progress: 0,
        error: null
    })

    const uploadImage = async (file: File): Promise<UploadResult | null> => {
        setUploadState({
            isUploading: true,
            progress: 0,
            error: null
        })

        try {
            const formData = new FormData()
            formData.append('image', file)

            const response = await fetch('/api/upload/image', {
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
        uploadImage,
        resetUploadState
    }
}
