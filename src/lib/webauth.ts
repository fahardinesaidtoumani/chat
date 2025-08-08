import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
} from '@simplewebauthn/server'
// Types pour obtenir la signature correcte
import type {
  GenerateRegistrationOptionsOpts,
  GenerateAuthenticationOptionsOpts,
  VerifyRegistrationResponseOpts,
  VerifyAuthenticationResponseOpts,
} from '@simplewebauthn/server'

// Configuration WebAuthn adapté pour développement et production
const isDevelopment = process.env.NODE_ENV === 'development'

// Configuration par défaut pour le serveur
export const webAuthnConfig = {
  rpName: process.env.WEBAUTHN_RP_NAME || "Chat FhrCreate",
  rpID: process.env.WEBAUTHN_RP_ID || "chatv2.fsaidtoumani.live", // Valeur par défaut pour le serveur
  origin: process.env.WEBAUTHN_ORIGIN || "https://chatv2.fsaidtoumani.live",
  timeout: 60000,
  attestationType: 'none' as const,
  userVerification: isDevelopment ? 'preferred' as const : 'required' as const,
}

// Fonction pour obtenir la configuration adaptée au contexte (client/serveur)
export const getWebAuthnConfig = (customOrigin?: string, customRpId?: string) => {
  let rpID = customRpId || webAuthnConfig.rpID
  let origin = customOrigin || webAuthnConfig.origin

  // Si on est côté client, utiliser le domaine actuel
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname
    const protocol = window.location.protocol

    // Si on accède via chat.fsaidtoumani.live (tunnel)
    if (hostname === 'chatv2.fsaidtoumani.live') {
      rpID = 'chatv2.fsaidtoumani.live'
      origin = 'https://chatv2.fsaidtoumani.live'
    } else if (hostname === 'localhost' || hostname === '127.0.0.1') {
      // En développement local
      rpID = 'localhost'
      origin = 'http://localhost:3010'
    } else {
      // Fallback : utiliser le hostname actuel
      rpID = hostname
      origin = `${protocol}//${hostname}${window.location.port ? ':' + window.location.port : ''}`
    }
  }

  console.log('WebAuthn Config:', { rpID, origin, isDevelopment, hostname: typeof window !== 'undefined' ? window.location.hostname : 'server' })

  return {
    ...webAuthnConfig,
    rpID,
    origin,
  }
}

// Types pour WebAuthn
export interface WebAuthnUser {
  id: string
  username: string
  displayName: string
  credentials: WebAuthnCredential[]
}

export interface WebAuthnCredential {
  credentialID: string
  credentialPublicKey: Uint8Array
  counter: number
  credentialDeviceType: string
  credentialBackedUp: boolean
  transports?: AuthenticatorTransport[]
}

// Générer les options d'inscription
export async function generateRegistrationOptionsForUser(
  user: { id: string; username: string; displayName?: string }
): Promise<PublicKeyCredentialCreationOptionsJSON> {
  const config = getWebAuthnConfig()

  const options = await generateRegistrationOptions({
    rpName: config.rpName,
    rpID: config.rpID,
    userID: new TextEncoder().encode(user.id),
    userName: user.username,
    userDisplayName: user.displayName || user.username,
    timeout: config.timeout,
    attestationType: config.attestationType,
    excludeCredentials: [], // TODO: Exclure les credentials existants
    authenticatorSelection: {
      authenticatorAttachment: 'platform', // Face ID, Touch ID, Windows Hello
      userVerification: config.userVerification,
      residentKey: 'preferred',
    },
    supportedAlgorithmIDs: [-7, -257], // ES256, RS256
  })

  return options
}

// Vérifier la réponse d'inscription
export async function verifyRegistrationForUser(
  expectedChallenge: string,
  registrationResponse: PublicKeyCredential,
  expectedOrigin?: string,
  expectedRPID?: string
) {
  const config = getWebAuthnConfig(expectedOrigin, expectedRPID)
  try {
    console.log('Verifying registration with config:', {
      rpID: config.rpID,
      origin: config.origin,
      challengeLength: expectedChallenge.length
    })

    const verification = await verifyRegistrationResponse({
      response: registrationResponse as any,
      expectedChallenge,
      expectedOrigin: config.origin,
      expectedRPID: config.rpID,
      requireUserVerification: true,
    })

    console.log('Raw verification result:', verification)

    return verification
  } catch (error) {
    console.error('Erreur lors de la vérification de l\'inscription:', error)
    throw error
  }
}

// Générer les options d'authentification
export async function generateAuthenticationOptionsForUser(
  userCredentials: WebAuthnCredential[] = []
): Promise<PublicKeyCredentialRequestOptionsJSON> {
  const config = getWebAuthnConfig()

  const options = await generateAuthenticationOptions({
    rpID: config.rpID,
    timeout: config.timeout,
    allowCredentials: userCredentials.map(cred => ({
      id: cred.credentialID, // Utiliser directement la string
      type: 'public-key',
      transports: cred.transports,
    })),
    userVerification: config.userVerification,
  })

  return options
}

// Vérifier la réponse d'authentification
export async function verifyAuthenticationForUser(
  expectedChallenge: string,
  authenticationResponse: any, // Change le type pour être plus flexible
  credentialPublicKey: Uint8Array,
  credentialCounter: number,
  expectedOrigin?: string,
  expectedRPID?: string
) {
  const config = getWebAuthnConfig(expectedOrigin, expectedRPID)
  try {
    console.log('Starting authentication verification with:', {
      challengeLength: expectedChallenge.length,
      credentialCounter,
      hasPublicKey: !!credentialPublicKey,
      publicKeyLength: credentialPublicKey?.length,
      responseId: authenticationResponse?.id,
      responseType: typeof authenticationResponse
    })

    try {
      // Dans SimpleWebAuthn v13, nous devons fournir l'objet credential
      const verification = await verifyAuthenticationResponse({
        response: authenticationResponse,
        expectedChallenge,
        expectedOrigin: config.origin,
        expectedRPID: config.rpID,
        requireUserVerification: true,
        credential: {
          id: authenticationResponse.id,
          publicKey: credentialPublicKey,
          counter: credentialCounter,
        }
      })

      console.log('Authentication verification result:', {
        verified: verification?.verified,
        hasAuthenticationInfo: !!verification?.authenticationInfo,
        rawResult: verification
      })

      return verification
    } catch (verifyError) {
      console.error('Error in verifyAuthenticationResponse:', verifyError)
      console.error('Error details:', {
        name: (verifyError as any)?.name,
        message: (verifyError as any)?.message,
        stack: (verifyError as any)?.stack?.substring(0, 500)
      })
      throw verifyError
    }
  } catch (error) {
    console.error('Erreur lors de la vérification de l\'authentification:', error)
    throw error
  }
}

// Utilitaire pour générer un ID court pour les utilisateurs
export function generateShortID(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let result = ''
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

// Validation côté client
export function isWebAuthnSupported(): boolean {
  return !!(
    typeof window !== 'undefined' &&
    window.navigator &&
    window.navigator.credentials &&
    window.PublicKeyCredential
  )
}

// Vérifier si l'appareil supporte les authenticators platform
export async function isPlatformAuthenticatorSupported(): Promise<boolean> {
  if (!isWebAuthnSupported()) return false

  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
  } catch {
    return false
  }
}

// Format des erreurs WebAuthn
export interface WebAuthnError {
  code: 'WEBAUTHN_NOT_SUPPORTED' | 'USER_CANCELLED' | 'TIMEOUT' | 'INVALID_DOMAIN' | 'UNKNOWN_ERROR'
  message: string
  details?: unknown
}

export function handleWebAuthnError(error: unknown): WebAuthnError {
  const err = error as any

  if (err?.name === 'NotSupportedError') {
    return {
      code: 'WEBAUTHN_NOT_SUPPORTED',
      message: 'WebAuthn n\'est pas supporté sur cet appareil',
      details: error
    }
  }

  if (err?.name === 'NotAllowedError') {
    return {
      code: 'USER_CANCELLED',
      message: 'Authentification annulée par l\'utilisateur',
      details: error
    }
  }

  if (err?.name === 'TimeoutError') {
    return {
      code: 'TIMEOUT',
      message: 'Timeout de l\'authentification',
      details: error
    }
  }

  if (err?.name === 'SecurityError') {
    return {
      code: 'INVALID_DOMAIN',
      message: 'Domaine non autorisé pour WebAuthn',
      details: error
    }
  }

  return {
    code: 'UNKNOWN_ERROR',
    message: 'Erreur inconnue lors de l\'authentification',
    details: error
  }
}