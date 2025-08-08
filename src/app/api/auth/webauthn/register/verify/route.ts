import { NextRequest, NextResponse } from 'next/server'
import { verifyRegistrationForUser, generateShortID } from '@/lib/webauth'
import { popRegistrationSession } from '@/lib/webauth-session'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    const { username, credential } = await request.json()

    if (!username || !credential) {
      return NextResponse.json(
        { error: 'Nom d\'utilisateur et credential requis' },
        { status: 400 }
      )
    }

    // Récupérer le challenge depuis la session
    const session = popRegistrationSession(username)
    if (!session) {
      console.error('Session not found for username:', username)
      return NextResponse.json(
        { error: 'Session d\'inscription expirée ou invalide' },
        { status: 400 }
      )
    }

    const expectedChallenge = session.challenge

    // Extraire l'origine de la requête
    const origin = request.headers.get('origin') ||
      request.headers.get('referer')?.split('/').slice(0, 3).join('/') ||
      'http://localhost:3010'

    const hostname = new URL(origin).hostname

    // Vérifier la credential avec les bons paramètres
    console.log('Verification attempt with:', {
      origin,
      hostname,
      expectedChallenge: expectedChallenge.substring(0, 20) + '...',
      username
    })

    const verification = await verifyRegistrationForUser(
      expectedChallenge,
      credential,
      origin,
      hostname
    )

    console.log('Verification result:', {
      verified: verification.verified,
      hasRegistrationInfo: !!verification.registrationInfo,
      credentialPublicKey: verification.registrationInfo?.credentialPublicKey ? 'present' : 'missing',
      registrationInfoDetails: verification.registrationInfo ? {
        counter: verification.registrationInfo.counter,
        credentialDeviceType: verification.registrationInfo.credentialDeviceType,
        credentialBackedUp: verification.registrationInfo.credentialBackedUp,
        credentialPublicKeyType: typeof verification.registrationInfo.credentialPublicKey,
        credentialPublicKeyLength: verification.registrationInfo.credentialPublicKey ? verification.registrationInfo.credentialPublicKey.length : 0
      } : null
    })

    if (!verification.verified) {
      console.error('Verification failed: not verified')
      return NextResponse.json(
        { error: 'Échec de la vérification de l\'inscription' },
        { status: 400 }
      )
    }

    if (!verification.registrationInfo) {
      console.error('Verification failed: no registration info')
      return NextResponse.json(
        { error: 'Informations d\'inscription manquantes' },
        { status: 400 }
      )
    }

    // Extraire la clé publique depuis la bonne propriété
    let credentialPublicKey = verification.registrationInfo.credential?.publicKey

    if (!credentialPublicKey) {
      console.error('No credential public key available')
      return NextResponse.json(
        { error: 'Clé publique de credential manquante' },
        { status: 400 }
      )
    }

    console.log('Credential public key extracted:', {
      length: credentialPublicKey.length,
      type: typeof credentialPublicKey
    })

    // Créer l'utilisateur en base de données
    const shortId = generateShortID()

    const user = await prisma.user.create({
      data: {
        username: username,
        displayName: username,
        shortId: shortId,
        isOnline: true,
        credentials: {
          create: {
            credentialID: credential.id,
            credentialPublicKey: Buffer.from(credentialPublicKey),
            counter: verification.registrationInfo.credential?.counter || 0,
            credentialDeviceType: verification.registrationInfo.credentialDeviceType,
            credentialBackedUp: verification.registrationInfo.credentialBackedUp,
            transports: JSON.stringify(credential.response.transports || [])
          }
        }
      },
      include: {
        credentials: true
      }
    })

    // Retourner l'utilisateur créé (sans les credentials sensibles)
    const userResponse = {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      shortId: user.shortId,
      isOnline: user.isOnline,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    }

    console.log('User created successfully:', userResponse.username)

    return NextResponse.json({
      verified: true,
      user: userResponse
    })

  } catch (error) {
    console.error('Erreur lors de la vérification de l\'inscription:', error)
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}