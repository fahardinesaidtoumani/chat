import { useState, useEffect } from 'react'
import { startRegistration, startAuthentication } from '@simplewebauthn/browser'
import type { PublicKeyCredentialCreationOptionsJSON, PublicKeyCredentialRequestOptionsJSON } from '@simplewebauthn/browser'
import { useAuthStore } from '@/stores/auth'

export interface UseWebAuthReturn {
  isSupported: boolean
  isPlatformSupported: boolean
  isLoading: boolean
  error: string | null
  register: (username: string) => Promise<void>
  authenticate: (username?: string) => Promise<void>
  checkSupport: () => Promise<void>
}

export function useWebAuth(): UseWebAuthReturn {
  const [isSupported, setIsSupported] = useState(false)
  const [isPlatformSupported, setIsPlatformSupported] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const { login, register: registerUser } = useAuthStore()

  // Vérifier le support WebAuthn
  const checkSupport = async () => {
    try {
      const supported = !!(
        typeof window !== 'undefined' &&
        window.navigator &&
        window.navigator.credentials &&
        window.PublicKeyCredential
      )

      setIsSupported(supported)

      if (supported) {
        const platformSupported = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
        setIsPlatformSupported(platformSupported)
      }
    } catch (err) {
      console.error('Erreur lors de la vérification du support WebAuthn:', err)
      setIsSupported(false)
      setIsPlatformSupported(false)
    }
  }

  // Inscription avec WebAuthn
  const register = async (username: string) => {
    if (!isSupported) {
      setError('WebAuthn n\'est pas supporté sur cet appareil')
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      // 1. Demander les options d'inscription au serveur
      const response = await fetch('/api/auth/webauthn/register/begin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username })
      })

      if (!response.ok) {
        throw new Error('Erreur lors de la génération des options d\'inscription')
      }

      const options: PublicKeyCredentialCreationOptionsJSON = await response.json()

      // 2. Générer les credentials avec l'authenticator
      const credential = await startRegistration({ optionsJSON: options })

      // 3. Envoyer la credential au serveur pour vérification
      const verificationResponse = await fetch('/api/auth/webauthn/register/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          credential
        })
      })

      if (!verificationResponse.ok) {
        const errorData = await verificationResponse.text()
        console.error('API Error:', verificationResponse.status, errorData)
        throw new Error(`Erreur lors de la vérification de l'inscription: ${verificationResponse.status}`)
      }

      const { verified, user } = await verificationResponse.json()

      if (verified && user) {
        // Mettre à jour le store d'authentification directement avec l'utilisateur créé
        const authStore = (await import('@/stores/auth')).useAuthStore
        authStore.getState().setUser(user)
      } else {
        throw new Error('Échec de la vérification de l\'inscription')
      }

    } catch (err: unknown) {
      console.error('Erreur lors de l\'inscription:', err)
      setError(handleWebAuthnError(err))
    } finally {
      setIsLoading(false)
    }
  }

  // Authentification avec WebAuthn
  const authenticate = async (username?: string) => {
    if (!isSupported) {
      setError('WebAuthn n\'est pas supporté sur cet appareil')
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      // 1. Demander les options d'authentification au serveur
      const response = await fetch('/api/auth/webauthn/authenticate/begin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username })
      })

      if (!response.ok) {
        throw new Error('Erreur lors de la génération des options d\'authentification')
      }

      const options: PublicKeyCredentialRequestOptionsJSON = await response.json()

      console.log('Authentication options received:', {
        challenge: options.challenge ? 'present' : 'missing',
        allowCredentials: options.allowCredentials?.length || 0,
        rpId: options.rpId
      })

      // 2. Authentifier avec l'authenticator  
      const credential = await startAuthentication({ optionsJSON: options })

      console.log('Authentication credential obtained:', {
        id: credential.id,
        type: credential.type,
        hasResponse: !!credential.response,
        hasAuthenticatorData: !!(credential.response as any)?.authenticatorData
      })

      // 3. Envoyer la credential au serveur pour vérification
      const verificationResponse = await fetch('/api/auth/webauthn/authenticate/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          credential
        })
      })

      if (!verificationResponse.ok) {
        const errorData = await verificationResponse.json().catch(() => ({ error: 'Erreur inconnue' }))
        console.error('Erreur de vérification:', errorData)
        throw new Error(`Erreur lors de la vérification: ${errorData.error || verificationResponse.statusText}`)
      }

      const { verified, user } = await verificationResponse.json()

      if (verified && user) {
        // Mettre à jour le store d'authentification avec les informations utilisateur
        await login(user)
      } else {
        throw new Error('Échec de l\'authentification')
      }

    } catch (err: unknown) {
      console.error('Erreur lors de l\'authentification:', err)
      setError(handleWebAuthnError(err))
    } finally {
      setIsLoading(false)
    }
  }

  // Vérifier le support au montage du composant
  useEffect(() => {
    checkSupport()
  }, [])

  return {
    isSupported,
    isPlatformSupported,
    isLoading,
    error,
    register,
    authenticate,
    checkSupport
  }
}

// Gestionnaire d'erreurs WebAuthn
function handleWebAuthnError(error: unknown): string {
  if (error && typeof error === 'object' && 'name' in error) {
    const err = error as { name: string; message?: string }

    if (err.name === 'NotSupportedError') {
      return 'WebAuthn n\'est pas supporté sur cet appareil'
    }

    if (err.name === 'NotAllowedError') {
      return 'Authentification annulée par l\'utilisateur'
    }

    if (err.name === 'TimeoutError') {
      return 'Timeout de l\'authentification'
    }

    if (err.name === 'SecurityError') {
      return 'Domaine non autorisé pour WebAuthn'
    }

    if (err.name === 'InvalidStateError') {
      return 'Un authenticator est déjà enregistré pour ce compte'
    }
  }

  if (error && typeof error === 'object' && 'message' in error) {
    return (error as { message: string }).message
  }

  if (error instanceof Error) {
    return error.message
  }

  return 'Erreur inconnue lors de l\'authentification'
}