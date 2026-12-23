import { NextRequest, NextResponse } from 'next/server'
import { verifyAuthenticationForUser } from '@/lib/webauth'
import { popAuthenticationSession } from '@/lib/webauth-session'
import { prisma } from '@/lib/prisma'
import { createSessionToken, SESSION_COOKIE_NAME, SESSION_TTL_SECONDS } from '@/lib/session'

export async function POST(request: NextRequest) {
  try {
    const { username, credential } = await request.json()

    if (!credential) {
      return NextResponse.json(
        { error: 'Credential requis' },
        { status: 400 }
      )
    }

    let sessionKey = username
    let user = null

    // Si pas de nom d'utilisateur fourni, c'est une détection automatique
    if (!username) {
      sessionKey = '__auto_detect__'

      // Trouver l'utilisateur par credentialID
      const userCredential = await prisma.webAuthnCredential.findFirst({
        where: { credentialID: credential.id },
        include: { user: { include: { credentials: true } } }
      })

      if (userCredential) {
        user = userCredential.user
      }
    } else {
      // Trouver l'utilisateur par nom d'utilisateur ou shortId
      user = await prisma.user.findFirst({
        where: {
          OR: [
            { username: username },
            { shortId: username.startsWith('@') ? username.substring(1) : username }
          ]
        },
        include: {
          credentials: true
        }
      })
    }

    // Récupérer le challenge depuis la session
    const session = popAuthenticationSession(sessionKey)
    if (!session) {
      console.error('Authentication session not found for key:', sessionKey)
      return NextResponse.json(
        { error: 'Session d\'authentification expirée ou invalide' },
        { status: 400 }
      )
    }

    const expectedChallenge = session.challenge

    if (!user) {
      return NextResponse.json(
        { error: 'Utilisateur non trouvé' },
        { status: 404 }
      )
    }

    // Trouver la credential correspondante
    console.log('User credentials available:', user.credentials?.map(c => ({
      id: c.credentialID,
      counter: c.counter
    })))
    console.log('Looking for credential ID:', credential.id)

    const userCredential = user.credentials?.find(cred => cred.credentialID === credential.id)
    if (!userCredential) {
      console.error('Credential not found. Available:', user.credentials?.map(c => c.credentialID))
      return NextResponse.json(
        { error: 'Credential non trouvée' },
        { status: 400 }
      )
    }

    console.log('Found credential:', {
      id: userCredential.credentialID,
      counter: userCredential.counter,
      hasPublicKey: !!userCredential.credentialPublicKey
    })

    // Extraire l'origine de la requête
    const origin = request.headers.get('origin') ||
      request.headers.get('referer')?.split('/').slice(0, 3).join('/') ||
      'http://localhost:3010'

    const hostname = new URL(origin).hostname

    console.log('Authentication verification attempt with:', {
      origin,
      hostname,
      expectedChallenge: expectedChallenge.substring(0, 20) + '...',
      username
    })

    // Convertir la clé publique en Uint8Array si nécessaire
    console.log('Raw credentialPublicKey from DB:', {
      type: typeof userCredential.credentialPublicKey,
      isBuffer: userCredential.credentialPublicKey instanceof Buffer,
      isUint8Array: userCredential.credentialPublicKey instanceof Uint8Array,
      length: userCredential.credentialPublicKey?.length,
      constructor: userCredential.credentialPublicKey?.constructor?.name
    })

    const credentialPublicKey = userCredential.credentialPublicKey instanceof Buffer
      ? new Uint8Array(userCredential.credentialPublicKey)
      : userCredential.credentialPublicKey

    console.log('Converted credentialPublicKey:', {
      type: typeof credentialPublicKey,
      isUint8Array: credentialPublicKey instanceof Uint8Array,
      length: credentialPublicKey?.length,
      firstFewBytes: credentialPublicKey ? Array.from(credentialPublicKey.slice(0, 10)) : null
    })

    console.log('Credential info:', {
      credentialID: userCredential.credentialID,
      counter: userCredential.counter,
      publicKeyType: typeof credentialPublicKey,
      publicKeyLength: credentialPublicKey?.length
    })

    // Vérifier la credential
    const verification = await verifyAuthenticationForUser(
      expectedChallenge,
      credential,
      credentialPublicKey,
      userCredential.counter,
      origin,
      hostname
    )

    console.log('Verification result from verifyAuthenticationForUser:', {
      verification,
      isNull: verification === null,
      isUndefined: verification === undefined,
      hasVerified: verification && 'verified' in verification
    })

    if (!verification) {
      console.error('Verification returned null/undefined')
      return NextResponse.json(
        { error: 'Erreur de vérification - résultat vide' },
        { status: 500 }
      )
    }

    if (!verification.verified) {
      console.error('Authentication verification failed')
      return NextResponse.json(
        { error: 'Échec de la vérification de l\'authentification' },
        { status: 400 }
      )
    }

    // Mettre à jour le compteur de la credential
    await prisma.webAuthnCredential.update({
      where: { id: userCredential.id },
      data: { counter: verification.authenticationInfo.newCounter }
    })

    // Mettre à jour le statut en ligne de l'utilisateur
    await prisma.user.update({
      where: { id: user.id },
      data: { isOnline: true }
    })

    // Retourner l'utilisateur (sans les credentials sensibles)
    const userResponse = {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      shortId: user.shortId,
      isOnline: true,
      lastSeen: new Date(),
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    }

    console.log('User authenticated successfully:', userResponse.username)

    const response = NextResponse.json({
      verified: true,
      user: userResponse
    })
    response.cookies.set(SESSION_COOKIE_NAME, createSessionToken(user.id), {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      maxAge: SESSION_TTL_SECONDS
    })
    return response

  } catch (error) {
    console.error('Erreur lors de la vérification de l\'authentification:', error)
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}