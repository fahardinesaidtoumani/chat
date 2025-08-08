// Test des types SimpleWebAuthn v13
import { verifyAuthenticationResponse } from '@simplewebauthn/server'
import type { VerifyAuthenticationResponseOpts } from '@simplewebauthn/server'

// Voir quelle est la signature exacte attendue
const testCall = async () => {
    // Cette fonction nous aidera à comprendre quels paramètres sont nécessaires
    const opts: VerifyAuthenticationResponseOpts = {
        response: {} as any,
        expectedChallenge: 'test',
        expectedOrigin: 'https://example.com',
        expectedRPID: 'example.com',
        requireUserVerification: true,
        // Autres paramètres possibles ?
    }

    console.log('Options types:', typeof opts)
}

export { testCall }
