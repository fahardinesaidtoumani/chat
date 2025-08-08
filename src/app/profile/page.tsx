'use client'

import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuthStore } from '@/stores/auth'
import { useClientAuth } from '@/hooks/useClientAuth'
import { ClientOnly } from '@/components/ClientOnly'
import { ForceUpdateButton } from '@/components/ForceUpdateButton'
import {
    UserIcon,
    PhotoIcon,
    PencilIcon,
    CheckIcon,
    XMarkIcon,
    CameraIcon,
    ArrowLeftIcon,
    TrashIcon
} from '@heroicons/react/24/outline'
import { useRouter } from 'next/navigation'

// Ajouter cette déclaration avant les interfaces
declare global {
    interface Window {
        socket: any; // Vous pouvez remplacer 'any' par le type précis de votre socket si disponible
    }
}

interface ProfileData {
    id: string
    username: string
    displayName?: string
    shortId: string
    avatar?: string
    createdAt: string
    updatedAt: string
}

export default function ProfilePage() {
    const LoadingScreen = () => (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
            <div className="text-center text-white">
                <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin mb-4 mx-auto" />
                <p className="text-sm opacity-75">Initialisation...</p>
            </div>
        </div>
    )

    return (
        <ClientOnly fallback={<LoadingScreen />}>
            <ProfilePageContent />
        </ClientOnly>
    )
}

function ProfilePageContent() {
    console.log('🎯 Page Profile en cours de chargement...')
    const router = useRouter()
    const { setUser } = useAuthStore()
    const { isInitialized, user, isAuthenticated, isMounted } = useClientAuth()
    const fileInputRef = useRef<HTMLInputElement>(null)

    const [profileData, setProfileData] = useState<ProfileData | null>(null)
    const [isEditing, setIsEditing] = useState(false)
    const [editDisplayName, setEditDisplayName] = useState('')
    const [isLoading, setIsLoading] = useState(true)
    const [isSaving, setSaving] = useState(false)
    const [isUploadingAvatar, setIsUploadingAvatar] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [success, setSuccess] = useState<string | null>(null)

    // Effet pour vérifier l'authentification quand elle est initialisée
    useEffect(() => {
        if (isInitialized) {
            if (!user && !isAuthenticated) {
                console.log('❌ Aucune authentification trouvée, redirection...')
                router.push('/')
            }
        }
    }, [isInitialized, user, isAuthenticated, router])

    // Effet pour charger le profil quand l'utilisateur est disponible
    useEffect(() => {
        if (isInitialized && user && !profileData) {
            console.log('✅ Chargement du profil pour user:', user.id)
            loadProfile()
        }
    }, [user, isInitialized, profileData]) // Attendre que l'auth soit initialisée

    const loadProfile = async () => {
        console.log('🔄 loadProfile appelé - User:', user)
        if (!user) {
            console.log('❌ Pas d\'utilisateur dans loadProfile')
            return
        }

        console.log('✅ Utilisateur présent, chargement du profil...')
        console.log('🔍 User ID pour API:', user.id)
        try {
            setIsLoading(true)
            const response = await fetch('/api/users/profile', {
                method: 'GET',
                headers: {
                    'user-id': user.id,
                    'Content-Type': 'application/json'
                }
            })

            console.log('📡 Réponse API:', response.status, response.statusText)

            if (!response.ok) {
                const errorData = await response.text()
                console.error('❌ Erreur API:', response.status, errorData)
                throw new Error(`Erreur ${response.status}: ${errorData}`)
            }

            const data = await response.json()
            console.log('✅ Données reçues:', data)
            setProfileData(data.user)
            setEditDisplayName(data.user.displayName || data.user.username)
        } catch (err: any) {
            console.error('Erreur de chargement du profil:', err)
            setError(`Impossible de charger le profil: ${err.message}`)
        } finally {
            setIsLoading(false)
        }
    }

    const handleSaveDisplayName = async () => {
        if (!profileData || !editDisplayName.trim()) {
            return
        }

        try {
            setSaving(true)
            setError(null)

            const response = await fetch('/api/users/profile', {
                method: 'PUT',
                headers: {
                    'user-id': profileData.id,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    displayName: editDisplayName.trim()
                })
            })

            if (!response.ok) {
                const errorData = await response.json()
                throw new Error(errorData.error || 'Erreur lors de la mise à jour')
            }

            const data = await response.json()
            setProfileData(data.user)

            // Mettre à jour le store global
            setUser(data.user)

            setIsEditing(false)
            setSuccess('Nom d\'affichage mis à jour avec succès')

            // Effacer le message de succès après 3 secondes
            setTimeout(() => setSuccess(null), 3000)

        } catch (err: any) {
            setError(err.message || 'Erreur lors de la mise à jour')
        } finally {
            setSaving(false)
        }
    }

    const handleCancelEdit = () => {
        setEditDisplayName(profileData?.displayName || profileData?.username || '')
        setIsEditing(false)
        setError(null)
    }

    const handleAvatarUpload = async (file: File) => {
        if (!profileData) return

        try {
            setIsUploadingAvatar(true)
            setError(null)

            const formData = new FormData()
            formData.append('avatar', file)

            const response = await fetch('/api/users/profile', {
                method: 'POST',
                headers: {
                    'user-id': profileData.id
                },
                body: formData
            })

            if (!response.ok) {
                const errorData = await response.json()
                throw new Error(errorData.error || 'Erreur lors de l\'upload')
            }

            const data = await response.json()
            setProfileData(data.user)

            // Mettre à jour le store global
            setUser(data.user)

            // Émettre l'événement Socket.io pour informer les autres utilisateurs
            if (typeof window !== 'undefined' && window.socket) {
                window.socket.emit('profile:avatar-updated', {
                    avatar: data.avatarUrl,
                    displayName: data.user.displayName
                })
            }

            setSuccess('Avatar mis à jour avec succès')
            setTimeout(() => setSuccess(null), 3000)

        } catch (err: any) {
            setError(err.message || 'Erreur lors de l\'upload de l\'avatar')
        } finally {
            setIsUploadingAvatar(false)
        }
    }

    const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0]
        if (file) {
            handleAvatarUpload(file)
        }
    }

    const getInitials = (name: string) => {
        return name
            .split(' ')
            .map(n => n[0])
            .join('')
            .toUpperCase()
            .slice(0, 2)
    }

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('fr-FR', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        })
    }

    // Afficher le loader si le composant n'est pas encore monté, si l'auth n'est pas encore initialisée ou si on charge
    if (!isMounted || !isInitialized || isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
                <div className="text-center text-white">
                    <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin mb-4 mx-auto" />
                    <p className="text-sm opacity-75">
                        {!isMounted ? 'Initialisation...' :
                            !isInitialized ? 'Vérification de l\'authentification...' : 'Chargement du profil...'}
                    </p>
                </div>
            </div>
        )
    }

    if (!profileData) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
                <div className="text-center text-white">
                    <p className="text-xl">Impossible de charger le profil</p>
                    <button
                        onClick={() => router.push('/')}
                        className="mt-4 px-4 py-2 bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
                    >
                        Retour à l'accueil
                    </button>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
            {/* Header avec bouton retour */}
            <div className="bg-white/10 backdrop-blur-sm border-b border-white/20">
                <div className="max-w-4xl mx-auto px-4 py-4 flex items-center">
                    <button
                        onClick={() => router.push('/')}
                        className="flex items-center space-x-2 text-white hover:text-gray-200 transition-colors"
                    >
                        <ArrowLeftIcon className="w-5 h-5" />
                        <span>Retour</span>
                    </button>
                    <h1 className="flex-1 text-center text-xl font-semibold text-white">Mon Profil</h1>
                    <div className="flex items-center space-x-2">
                        <ForceUpdateButton />
                    </div>
                </div>
            </div>

            <div className="max-w-4xl mx-auto px-4 py-8">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 overflow-hidden"
                >
                    {/* Notifications de succès/erreur */}
                    <AnimatePresence>
                        {success && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="bg-green-500/20 border-b border-green-400/30 px-6 py-3"
                            >
                                <div className="flex items-center space-x-2">
                                    <CheckIcon className="w-5 h-5 text-green-400" />
                                    <span className="text-green-300">{success}</span>
                                </div>
                            </motion.div>
                        )}

                        {error && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="bg-red-500/20 border-b border-red-400/30 px-6 py-3"
                            >
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-2">
                                        <XMarkIcon className="w-5 h-5 text-red-400" />
                                        <span className="text-red-300">{error}</span>
                                    </div>
                                    <button
                                        onClick={() => setError(null)}
                                        className="text-red-400 hover:text-red-300"
                                    >
                                        <XMarkIcon className="w-4 h-4" />
                                    </button>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Section Avatar */}
                    <div className="p-8 text-center">
                        <div className="relative inline-block">
                            <motion.div
                                className="relative w-32 h-32 mx-auto mb-4"
                                whileHover={{ scale: 1.05 }}
                            >
                                {profileData.avatar ? (
                                    <img
                                        src={profileData.avatar}
                                        alt="Avatar"
                                        className="w-full h-full rounded-full object-cover border-4 border-white/20"
                                    />
                                ) : (
                                    <div className="w-full h-full rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white text-4xl font-bold border-4 border-white/20">
                                        {getInitials(profileData.displayName || profileData.username)}
                                    </div>
                                )}

                                {/* Bouton pour changer l'avatar */}
                                <motion.button
                                    whileHover={{ scale: 1.1 }}
                                    whileTap={{ scale: 0.9 }}
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={isUploadingAvatar}
                                    className="absolute bottom-0 right-0 w-10 h-10 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 rounded-full flex items-center justify-center text-white border-2 border-white transition-colors"
                                >
                                    {isUploadingAvatar ? (
                                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    ) : (
                                        <CameraIcon className="w-5 h-5" />
                                    )}
                                </motion.button>
                            </motion.div>

                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                onChange={handleFileSelect}
                                className="hidden"
                            />
                        </div>

                        {/* Informations de base */}
                        <div className="space-y-2">
                            <h2 className="text-2xl font-bold text-white">
                                {profileData.displayName || profileData.username}
                            </h2>
                            <p className="text-gray-300">@{profileData.shortId}</p>
                            <p className="text-sm text-gray-400">
                                Inscrit le {formatDate(profileData.createdAt)}
                            </p>
                        </div>
                    </div>

                    {/* Section édition du nom d'affichage */}
                    <div className="p-6 border-t border-white/10">
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <h3 className="text-lg font-semibold text-white">Informations du profil</h3>
                                {!isEditing && (
                                    <motion.button
                                        whileHover={{ scale: 1.05 }}
                                        whileTap={{ scale: 0.95 }}
                                        onClick={() => setIsEditing(true)}
                                        className="flex items-center space-x-2 px-3 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-white transition-colors"
                                    >
                                        <PencilIcon className="w-4 h-4" />
                                        <span>Modifier</span>
                                    </motion.button>
                                )}
                            </div>

                            {/* Nom d'utilisateur (non modifiable) */}
                            <div className="space-y-2">
                                <label className="block text-sm font-medium text-gray-300">
                                    Nom d'utilisateur (non modifiable)
                                </label>
                                <div className="px-3 py-2 bg-gray-800/50 border border-gray-600 rounded-lg text-gray-400">
                                    {profileData.username}
                                </div>
                                <p className="text-xs text-gray-500">
                                    Ce nom est utilisé pour l'authentification et ne peut pas être modifié
                                </p>
                            </div>

                            {/* Nom d'affichage */}
                            <div className="space-y-2">
                                <label className="block text-sm font-medium text-gray-300">
                                    Nom d'affichage
                                </label>

                                {isEditing ? (
                                    <div className="flex space-x-2">
                                        <input
                                            type="text"
                                            value={editDisplayName}
                                            onChange={(e) => setEditDisplayName(e.target.value)}
                                            placeholder="Votre nom d'affichage"
                                            className="flex-1 px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-blue-400"
                                            maxLength={50}
                                        />
                                        <motion.button
                                            whileHover={{ scale: 1.05 }}
                                            whileTap={{ scale: 0.95 }}
                                            onClick={handleSaveDisplayName}
                                            disabled={isSaving || !editDisplayName.trim()}
                                            className="px-3 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 rounded-lg text-white transition-colors"
                                        >
                                            {isSaving ? (
                                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                            ) : (
                                                <CheckIcon className="w-4 h-4" />
                                            )}
                                        </motion.button>
                                        <motion.button
                                            whileHover={{ scale: 1.05 }}
                                            whileTap={{ scale: 0.95 }}
                                            onClick={handleCancelEdit}
                                            className="px-3 py-2 bg-gray-600 hover:bg-gray-700 rounded-lg text-white transition-colors"
                                        >
                                            <XMarkIcon className="w-4 h-4" />
                                        </motion.button>
                                    </div>
                                ) : (
                                    <div className="px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white">
                                        {profileData.displayName || 'Non défini'}
                                    </div>
                                )}

                                <p className="text-xs text-gray-500">
                                    Ce nom sera visible par les autres utilisateurs
                                </p>
                            </div>

                            {/* ID court */}
                            <div className="space-y-2">
                                <label className="block text-sm font-medium text-gray-300">
                                    ID court
                                </label>
                                <div className="px-3 py-2 bg-gray-800/50 border border-gray-600 rounded-lg text-gray-400">
                                    @{profileData.shortId}
                                </div>
                                <p className="text-xs text-gray-500">
                                    Les autres utilisateurs peuvent vous ajouter avec cet ID
                                </p>
                            </div>
                        </div>
                    </div>
                </motion.div>
            </div>
        </div>
    )
}
