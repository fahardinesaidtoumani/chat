// Gestion des sessions WebAuthn pour stocker les challenges
interface WebAuthnSession {
    challenge: string
    username: string
    tempUserId: string
    createdAt: Date
}

// Stockage temporaire en mémoire (en production, utiliser Redis)
// Utiliser globalThis pour éviter la perte lors du hot reload
declare global {
    var webAuthnSessions: Map<string, WebAuthnSession> | undefined
}

const pendingSessions = globalThis.webAuthnSessions ?? new Map<string, WebAuthnSession>()
globalThis.webAuthnSessions = pendingSessions

// Nettoyer les sessions expirées (plus de 5 minutes)
const SESSION_TIMEOUT = 5 * 60 * 1000 // 5 minutes

function cleanupExpiredSessions() {
    const now = new Date()
    for (const [key, session] of pendingSessions.entries()) {
        if (now.getTime() - session.createdAt.getTime() > SESSION_TIMEOUT) {
            pendingSessions.delete(key)
        }
    }
}

// Stocker une session d'inscription
export function storeRegistrationSession(username: string, challenge: string, tempUserId: string): void {
    cleanupExpiredSessions()

    const session = {
        challenge,
        username,
        tempUserId,
        createdAt: new Date()
    }

    pendingSessions.set(username, session)
    console.log('Session stored:', { username, sessionCount: pendingSessions.size })
}

// Récupérer et supprimer une session d'inscription
export function popRegistrationSession(username: string): WebAuthnSession | null {
    cleanupExpiredSessions()

    console.log('Looking for session:', { username, availableSessions: Array.from(pendingSessions.keys()) })

    const session = pendingSessions.get(username)
    if (session) {
        pendingSessions.delete(username)
        console.log('Session found and removed:', { username, sessionCount: pendingSessions.size })
        return session
    }

    console.log('Session not found:', { username, sessionCount: pendingSessions.size })
    return null
}

// Stocker une session d'authentification
export function storeAuthenticationSession(username: string, challenge: string): void {
    cleanupExpiredSessions()

    pendingSessions.set(`auth_${username}`, {
        challenge,
        username,
        tempUserId: '', // Pas nécessaire pour l'auth
        createdAt: new Date()
    })
}

// Récupérer et supprimer une session d'authentification
export function popAuthenticationSession(username: string): WebAuthnSession | null {
    cleanupExpiredSessions()

    const session = pendingSessions.get(`auth_${username}`)
    if (session) {
        pendingSessions.delete(`auth_${username}`)
        return session
    }

    return null
} 